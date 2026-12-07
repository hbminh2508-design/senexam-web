import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getDhqghnActor } from '@/lib/dhqghnAuth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const actor = await getDhqghnActor(request)
    if (!actor) return NextResponse.json({ error: 'Vui lòng đăng nhập' }, { status: 401 })

    const db: any = getSupabaseAdmin()

    const [{ data: subjects }, { data: articles }, { data: progressRows }, { data: attempts }] =
      await Promise.all([
        db
          .from('vnu_subjects')
          .select('id, slug, name, short_name, code, status, sort_order')
          .is('deleted_at', null)
          .in('status', ['published', 'coming_soon'])
          .order('sort_order', { ascending: true }),
        db
          .from('vnu_theory_articles')
          .select('id, subject_id, slug, title')
          .is('deleted_at', null)
          .eq('status', 'published'),
        db
          .from('vnu_user_progress')
          .select('subject_id, article_id, is_completed, scroll_percent, last_accessed_at')
          .eq('user_id', actor.id)
          .order('last_accessed_at', { ascending: false }),
        db
          .from('vnu_user_attempts')
          .select('id, subject_id, question_id, is_correct, created_at')
          .eq('user_id', actor.id)
          .order('created_at', { ascending: false })
          .limit(200),
      ])

    const subjectStats = (subjects || []).map((s: any) => {
      const subjArticles = (articles || []).filter((a: any) => a.subject_id === s.id)
      const completed = (progressRows || []).filter(
        (p: any) => p.subject_id === s.id && p.is_completed
      )
      const subjAttempts = (attempts || []).filter((a: any) => a.subject_id === s.id)
      const correctAttempts = subjAttempts.filter((a: any) => a.is_correct).length
      const progressPercent =
        subjArticles.length > 0
          ? Math.min(100, Math.round((completed.length / subjArticles.length) * 100))
          : 0
      return {
        ...s,
        totalArticles: subjArticles.length,
        completedArticles: completed.length,
        progressPercent,
        totalAttempts: subjAttempts.length,
        correctAttempts,
        accuracyPercent:
          subjAttempts.length > 0 ? Math.round((correctAttempts / subjAttempts.length) * 100) : 0,
      }
    })

    const articleMap: Record<string, any> = {}
    for (const a of articles || []) articleMap[a.id] = a
    const subjectMap: Record<string, any> = {}
    for (const s of subjects || []) subjectMap[s.id] = s

    const recentReadings = (progressRows || [])
      .slice(0, 10)
      .map((p: any) => {
        const art = articleMap[p.article_id]
        const subj = subjectMap[p.subject_id]
        if (!art || !subj) return null
        return {
          ...p,
          articleTitle: art.title,
          subjectName: subj.name,
          href: `/dhqghn-dashboard/theory/${subj.slug}/${art.slug}`,
        }
      })
      .filter(Boolean)

    return NextResponse.json({
      success: true,
      subjectStats,
      recentReadings,
      totalAttempts: (attempts || []).length,
      totalCorrect: (attempts || []).filter((a: any) => a.is_correct).length,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải tiến độ học tập' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const actor = await getDhqghnActor(request)
    if (!actor) return NextResponse.json({ error: 'Vui lòng đăng nhập' }, { status: 401 })

    const body = await request.json().catch(() => null)
    const { subjectId, articleId, isCompleted, scrollPercent = 0, lastPositionJson = {} } = body || {}
    if (!subjectId || !articleId) {
      return NextResponse.json({ error: 'Thiếu subjectId hoặc articleId' }, { status: 400 })
    }

    const db: any = getSupabaseAdmin()
    const { data: existing } = await db
      .from('vnu_user_progress')
      .select('is_completed, scroll_percent')
      .eq('user_id', actor.id)
      .eq('article_id', articleId)
      .maybeSingle()

    const payload = {
      user_id: actor.id,
      subject_id: subjectId,
      article_id: articleId,
      is_completed:
        typeof isCompleted === 'boolean' ? isCompleted : Boolean(existing?.is_completed),
      scroll_percent: Math.max(0, Math.min(100, Number(scrollPercent) || existing?.scroll_percent || 0)),
      last_position_json: lastPositionJson || {},
      last_accessed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { error } = await db
      .from('vnu_user_progress')
      .upsert(payload, { onConflict: 'user_id,article_id' })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, progress: payload })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi cập nhật tiến độ' }, { status: 500 })
  }
}
