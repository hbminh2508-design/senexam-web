import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getDhqghnActor } from '@/lib/dhqghnAuth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const actor = await getDhqghnActor(request)
    if (!actor) {
      return NextResponse.json({ error: 'Vui lòng đăng nhập để xem Sổ tay lỗi sai' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const subjectSlug = (searchParams.get('subjectSlug') || 'pldc').trim()
    const includeResolved = searchParams.get('includeResolved') === '1'
    const reasonFilter = (searchParams.get('reason') || '').trim()

    const db: any = getSupabaseAdmin()
    const { data: subject } = await db
      .from('vnu_subjects')
      .select('id, slug, name, short_name')
      .eq('slug', subjectSlug)
      .maybeSingle()

    if (!subject) {
      return NextResponse.json({ error: 'Không tìm thấy học phần' }, { status: 404 })
    }

    let query = db
      .from('vnu_user_mistakes')
      .select('*')
      .eq('user_id', actor.id)
      .eq('subject_id', subject.id)
      .order('last_wrong_at', { ascending: false })

    if (!includeResolved) query = query.eq('resolved', false)
    if (reasonFilter) query = query.eq('error_reason', reasonFilter)

    const { data: mistakes, error } = await query
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    const qIds = (mistakes || []).map((m: any) => m.question_id)
    if (qIds.length === 0) {
      return NextResponse.json({ success: true, subject, mistakes: [] })
    }

    const [{ data: questions }, { data: options }, { data: articles }, { data: legalRefs }, { data: kus }] =
      await Promise.all([
        db
          .from('vnu_questions')
          .select('id, stem_md, explanation_md, distractor_notes_md, key_takeaway, source_citation, correct_answer_json, theory_article_id, cognitive_level')
          .in('id', qIds),
        db
          .from('vnu_question_options')
          .select('id, question_id, option_key, content_md, is_correct, sort_order')
          .in('question_id', qIds)
          .order('sort_order', { ascending: true }),
        db.from('vnu_theory_articles').select('id, slug, title').eq('subject_id', subject.id),
        db.from('vnu_legal_references').select('question_id, legal_article_id').in('question_id', qIds),
        db.from('vnu_knowledge_units').select('id, slug, title').eq('subject_id', subject.id),
      ])

    const legalIds = Array.from(new Set((legalRefs || []).map((r: any) => r.legal_article_id).filter(Boolean)))
    const { data: legalArts } = legalIds.length
      ? await db.from('vnu_legal_articles').select('id, cite_key, article_number, article_title').in('id', legalIds)
      : { data: [] }

    // Also resolve equivalent questions per KU so user can retry a parallel question instead of memorizing option letter
    const kuIds = Array.from(new Set((mistakes || []).map((m: any) => m.knowledge_unit_id).filter(Boolean)))
    const { data: peerMappings } = kuIds.length
      ? await db.from('vnu_question_knowledge_mappings').select('question_id, knowledge_unit_id').in('knowledge_unit_id', kuIds)
      : { data: [] }

    const qMap = Object.fromEntries((questions || []).map((q: any) => [q.id, q]))
    const artMap = Object.fromEntries((articles || []).map((a: any) => [a.id, a]))
    const kuMap = Object.fromEntries((kus || []).map((k: any) => [k.id, k]))
    const legalById = Object.fromEntries((legalArts || []).map((l: any) => [l.id, l]))

    const optsByQ: Record<string, any[]> = {}
    for (const o of options || []) {
      ;(optsByQ[o.question_id] = optsByQ[o.question_id] || []).push(o)
    }

    const legByQ: Record<string, any[]> = {}
    for (const r of legalRefs || []) {
      const la = legalById[r.legal_article_id]
      if (la && r.question_id) {
        ;(legByQ[r.question_id] = legByQ[r.question_id] || []).push(la)
      }
    }

    const peerByKu: Record<string, string[]> = {}
    for (const pm of peerMappings || []) {
      ;(peerByKu[pm.knowledge_unit_id] = peerByKu[pm.knowledge_unit_id] || []).push(pm.question_id)
    }

    const enriched = (mistakes || [])
      .map((m: any) => {
        const q = qMap[m.question_id]
        if (!q) return null
        const opts = optsByQ[q.id] || []
        const selRaw = m.last_selected_answer_json
        const selOpt = opts.find((o: any) => o.id === selRaw || o.option_key === selRaw)
        const corOpt = opts.find((o: any) => o.is_correct)
        const art = q.theory_article_id ? artMap[q.theory_article_id] : null
        const ku = m.knowledge_unit_id ? kuMap[m.knowledge_unit_id] : null
        const peers = (m.knowledge_unit_id ? peerByKu[m.knowledge_unit_id] : []) || []
        const eqId = peers.find((pid) => pid !== q.id) || null

        return {
          ...m,
          question: q,
          selectedOptionText: selOpt ? `${selOpt.option_key}. ${selOpt.content_md}` : String(selRaw || 'Chưa rõ'),
          correctOptionText: corOpt ? `${corOpt.option_key}. ${corOpt.content_md}` : String(q.correct_answer_json || ''),
          theoryArticle: art ? { title: art.title, href: `/dhqghn-dashboard/theory/${subject.slug}/${art.slug}` } : null,
          knowledgeUnit: ku || null,
          legalArticles: legByQ[q.id] || [],
          equivalentQuestionId: eqId,
        }
      })
      .filter(Boolean)

    return NextResponse.json({
      success: true,
      subject,
      mistakes: enriched,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải sổ tay lỗi sai' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const actor = await getDhqghnActor(request)
    if (!actor) return NextResponse.json({ error: 'Cần đăng nhập' }, { status: 401 })

    const body = await request.json().catch(() => null)
    const { id, errorReason, resolved } = body || {}
    if (!id) return NextResponse.json({ error: 'Thiếu mã lỗi sai' }, { status: 400 })

    const payload: Record<string, any> = { last_reviewed_at: new Date().toISOString() }
    if (errorReason !== undefined) payload.error_reason = errorReason
    if (resolved !== undefined) payload.resolved = Boolean(resolved)

    const db: any = getSupabaseAdmin()
    const { error } = await db
      .from('vnu_user_mistakes')
      .update(payload)
      .eq('id', id)
      .eq('user_id', actor.id)

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi cập nhật sổ tay lỗi sai' }, { status: 500 })
  }
}
