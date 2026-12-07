import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getDhqghnActor } from '@/lib/dhqghnAuth'

export const dynamic = 'force-dynamic'

/**
 * Safely imports legacy localStorage (`nnpl.study.v1`) progress, personal highlights, and question history
 * into the user's Supabase ĐHQGHN Dashboard account without duplicates or overwriting newer data.
 */
export async function POST(request: Request) {
  try {
    const actor = await getDhqghnActor(request)
    if (!actor) return NextResponse.json({ error: 'Vui lòng đăng nhập để đồng bộ tiến độ' }, { status: 401 })

    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Dữ liệu cần đồng bộ không hợp lệ' }, { status: 400 })
    }

    const { theoryRead = {}, theoryMarks = {}, history = [] } = body
    const db: any = getSupabaseAdmin()

    const { data: pldc } = await db
      .from('vnu_subjects')
      .select('id')
      .eq('slug', 'pldc')
      .maybeSingle()

    if (!pldc) return NextResponse.json({ error: 'Học phần PLĐC chưa sẵn sàng' }, { status: 404 })

    const [{ data: articles }, { data: questions }] = await Promise.all([
      db.from('vnu_theory_articles').select('id, slug, content_md').eq('subject_id', pldc.id),
      db.from('vnu_questions').select('id, legacy_id').eq('subject_id', pldc.id),
    ])

    const articleBySlug: Record<string, any> = {}
    for (const a of articles || []) articleBySlug[a.slug] = a
    const qIdByLegacy: Record<string, string> = {}
    for (const q of questions || []) {
      if (q.legacy_id) qIdByLegacy[q.legacy_id] = q.id
    }

    let importedProgress = 0
    let importedHighlights = 0
    let importedAttempts = 0
    const unmappedItems: string[] = []

    // 1. Import reading progress from theoryRead (`{ "1-state": true, ... }`)
    const lessonNumbersTouched = new Set<number>()
    for (const [k, done] of Object.entries(theoryRead || {})) {
      if (!done) continue
      const match = String(k).match(/^(\d+)-/)
      if (match) lessonNumbersTouched.add(Number(match[1]))
    }
    for (const lessonNum of lessonNumbersTouched) {
      const art = articleBySlug[`bai-${lessonNum}`]
      if (!art) {
        unmappedItems.push(`Tiến độ Bài ${lessonNum}`)
        continue
      }
      const { data: existing } = await db
        .from('vnu_user_progress')
        .select('id')
        .eq('user_id', actor.id)
        .eq('article_id', art.id)
        .maybeSingle()
      if (!existing) {
        await db.from('vnu_user_progress').insert({
          user_id: actor.id,
          subject_id: pldc.id,
          article_id: art.id,
          is_completed: true,
          scroll_percent: 100,
        })
        importedProgress++
      }
    }

    // 2. Import personal highlights from theoryMarks (`{ "1-state-0": [{ from, to, text? }] }`)
    const { data: existingHls } = await db
      .from('vnu_user_highlights')
      .select('article_id, selected_text')
      .eq('user_id', actor.id)
    const existingHlSet = new Set((existingHls || []).map((h: any) => `${h.article_id}:${h.selected_text}`))

    for (const [key, ranges] of Object.entries(theoryMarks || {})) {
      if (!Array.isArray(ranges) || ranges.length === 0) continue
      const m = String(key).match(/^(\d+)-/)
      const lessonNum = m ? Number(m[1]) : null
      const art = lessonNum ? articleBySlug[`bai-${lessonNum}`] : null
      if (!art) {
        unmappedItems.push(`Highlight ${key}`)
        continue
      }
      for (const r of ranges) {
        const snippet =
          typeof r?.text === 'string' && r.text.trim()
            ? r.text.trim()
            : `Đoạn đánh dấu cũ (${key} · vị trí ${r?.from ?? 0}–${r?.to ?? 0})`
        const dedupeKey = `${art.id}:${snippet}`
        if (existingHlSet.has(dedupeKey)) continue
        await db.from('vnu_user_highlights').insert({
          user_id: actor.id,
          article_id: art.id,
          selected_text: snippet.slice(0, 1000),
          color: 'yellow',
          note: 'Nhập tự động từ sổ tay PLĐC cũ',
        })
        existingHlSet.add(dedupeKey)
        importedHighlights++
      }
    }

    // 3. Import practice attempt history safely
    const { data: existingAttempts } = await db
      .from('vnu_user_attempts')
      .select('question_id')
      .eq('user_id', actor.id)
      .eq('subject_id', pldc.id)
    const attemptedSet = new Set((existingAttempts || []).map((a: any) => a.question_id))

    if (Array.isArray(history)) {
      for (const h of history) {
        const answers = h?.answers && typeof h.answers === 'object' ? h.answers : {}
        const wrongSet = new Set(Array.isArray(h?.wrong) ? h.wrong : [])
        for (const [legacyQId, choiceIdx] of Object.entries(answers)) {
          const newQId = qIdByLegacy[legacyQId]
          if (!newQId || attemptedSet.has(newQId)) continue
          await db.from('vnu_user_attempts').insert({
            user_id: actor.id,
            subject_id: pldc.id,
            question_id: newQId,
            selected_answer_json: String.fromCharCode(65 + Number(choiceIdx || 0)),
            is_correct: !wrongSet.has(legacyQId),
            time_spent_sec: 0,
          })
          attemptedSet.add(newQId)
          importedAttempts++
        }
      }
    }

    return NextResponse.json({
      success: true,
      importedProgress,
      importedHighlights,
      importedAttempts,
      unmappedItems,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi nhập dữ liệu học tập cũ' }, { status: 500 })
  }
}
