import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getDhqghnActor } from '@/lib/dhqghnAuth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const db: any = getSupabaseAdmin()
    const actor = await getDhqghnActor(request)

    const { data: settingsRows } = await db
      .from('vnu_settings')
      .select('key, value_json')

    const settings: Record<string, any> = {}
    for (const row of settingsRows || []) {
      settings[row.key] = row.value_json
    }
    const showComingSoon = settings.show_coming_soon?.enabled !== false

    const allowedStatuses = showComingSoon ? ['published', 'coming_soon'] : ['published']
    const { data: subjects, error: subjErr } = await db
      .from('vnu_subjects')
      .select('id, slug, name, short_name, code, icon, thumbnail_url, description, unit_label, status, enable_theory, enable_exercise, enable_test, sort_order, created_at')
      .is('deleted_at', null)
      .in('status', allowedStatuses)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })

    if (subjErr) {
      return NextResponse.json({ error: subjErr.message }, { status: 500 })
    }

    const [{ data: theoryRows }, { data: questionRows }, { data: testRows }] = await Promise.all([
      db.from('vnu_theory_articles').select('id, subject_id').is('deleted_at', null).eq('status', 'published'),
      db.from('vnu_questions').select('id, subject_id').is('deleted_at', null).eq('status', 'published'),
      db.from('vnu_tests').select('id, subject_id').is('deleted_at', null).in('status', ['published', 'coming_soon']),
    ])

    let userProgressRows: any[] = []
    if (actor) {
      const { data: prog } = await db
        .from('vnu_user_progress')
        .select('subject_id, article_id, is_completed')
        .eq('user_id', actor.id)
        .eq('is_completed', true)
      userProgressRows = prog || []
    }

    const theoryCounts: Record<string, number> = {}
    for (const r of theoryRows || []) theoryCounts[r.subject_id] = (theoryCounts[r.subject_id] || 0) + 1

    const questionCounts: Record<string, number> = {}
    for (const r of questionRows || []) questionCounts[r.subject_id] = (questionCounts[r.subject_id] || 0) + 1

    const testCounts: Record<string, number> = {}
    for (const r of testRows || []) testCounts[r.subject_id] = (testCounts[r.subject_id] || 0) + 1

    const completedCounts: Record<string, number> = {}
    for (const p of userProgressRows) completedCounts[p.subject_id] = (completedCounts[p.subject_id] || 0) + 1

    const enrichedSubjects = (subjects || []).map((s: any) => {
      const theoryCount = theoryCounts[s.id] || 0
      const questionCount = questionCounts[s.id] || 0
      const testCount = testCounts[s.id] || 0
      const completedTheoryCount = completedCounts[s.id] || 0
      const progressPercent =
        theoryCount > 0 ? Math.min(100, Math.round((completedTheoryCount / theoryCount) * 100)) : 0

      return {
        ...s,
        theoryCount,
        questionCount,
        testCount,
        completedTheoryCount,
        progressPercent,
      }
    })

    return NextResponse.json({
      success: true,
      actor,
      settings,
      subjects: enrichedSubjects,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải tổng quan ĐHQGHN Dashboard' }, { status: 500 })
  }
}
