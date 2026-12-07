import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getDhqghnActor } from '@/lib/dhqghnAuth'

export const dynamic = 'force-dynamic'

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params
    const db: any = getSupabaseAdmin()
    const actor = await getDhqghnActor(request)

    const { data: subject } = await db
      .from('vnu_subjects')
      .select('id, slug, name, short_name, code, unit_label, status, enable_exercise')
      .eq('slug', slug)
      .is('deleted_at', null)
      .in('status', ['published', 'coming_soon'])
      .maybeSingle()

    if (!subject) {
      return NextResponse.json({ error: 'Không tìm thấy học phần' }, { status: 404 })
    }

    const [{ data: units }, { data: sets }, { data: questions }] = await Promise.all([
      db
        .from('vnu_units')
        .select('id, slug, title, unit_type, sort_order')
        .eq('subject_id', subject.id)
        .is('deleted_at', null)
        .eq('status', 'published')
        .order('sort_order', { ascending: true }),
      db
        .from('vnu_exercise_sets')
        .select('id, unit_id, slug, title, description, sort_order')
        .eq('subject_id', subject.id)
        .is('deleted_at', null)
        .eq('status', 'published')
        .order('sort_order', { ascending: true }),
      db
        .from('vnu_questions')
        .select('id, unit_id, difficulty, tags, question_type')
        .eq('subject_id', subject.id)
        .is('deleted_at', null)
        .eq('status', 'published'),
    ])

    const tagSet = new Set<string>()
    const difficultyCounts: Record<string, number> = { easy: 0, medium: 0, hard: 0 }
    const unitQuestionCounts: Record<string, number> = {}

    for (const q of questions || []) {
      if (difficultyCounts[q.difficulty] !== undefined) difficultyCounts[q.difficulty] += 1
      if (q.unit_id) unitQuestionCounts[q.unit_id] = (unitQuestionCounts[q.unit_id] || 0) + 1
      if (Array.isArray(q.tags)) q.tags.forEach((t: string) => tagSet.add(t))
    }

    let wrongCount = 0
    let bookmarkedCount = 0
    if (actor) {
      const [{ data: wrongRows }, { count: bmCount }] = await Promise.all([
        db
          .from('vnu_user_attempts')
          .select('question_id')
          .eq('user_id', actor.id)
          .eq('subject_id', subject.id)
          .eq('is_correct', false),
        db
          .from('vnu_user_bookmarks')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', actor.id)
          .eq('subject_id', subject.id)
          .eq('item_type', 'question'),
      ])
      wrongCount = new Set((wrongRows || []).map((w: any) => w.question_id)).size
      bookmarkedCount = bmCount || 0
    }

    return NextResponse.json({
      success: true,
      subject,
      units: (units || []).map((u: any) => ({
        ...u,
        questionCount: unitQuestionCounts[u.id] || 0,
      })),
      exerciseSets: sets || [],
      totalQuestions: (questions || []).length,
      tags: Array.from(tagSet).sort(),
      difficultyCounts,
      wrongCount,
      bookmarkedCount,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải ngân hàng câu hỏi' }, { status: 500 })
  }
}
