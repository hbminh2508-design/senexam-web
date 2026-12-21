import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { requirePortalAccess } from '@/lib/portalAuth'
import { computeWeightedGrade, type PortalGradeItemInput } from '@/lib/portalUtils'

export const dynamic = 'force-dynamic'

async function safeQuery<T = any>(builder: PromiseLike<T>): Promise<any> {
  try {
    return await builder
  } catch (err: any) {
    return { data: [], error: err }
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await requirePortalAccess(request)
  if (!actor) {
    return NextResponse.json({ error: 'Không có quyền truy cập VNU Portal.' }, { status: 403 })
  }

  const { id } = await context.params
  const courseId = String(id || '').trim()
  const db: any = getSupabaseAdmin()

  let categories: any[] = []
  let quizLinks: any[] = []

  if (!courseId.startsWith('vnu-') && !courseId.startsWith('fepn-')) {
    const [catRes, qlRes] = await Promise.all([
      safeQuery(db.from('portal_grade_categories').select('id, name, weight, sort_order').eq('course_id', courseId).order('sort_order', { ascending: true })),
      safeQuery(db.from('portal_quiz_links').select('id, title, quiz_type, exam_id, external_url, grade_category_id, max_score, due_at, exams(id, title)').eq('course_id', courseId).order('sort_order', { ascending: true })),
    ])
    categories = Array.isArray(catRes?.data) ? catRes.data : []
    quizLinks = Array.isArray(qlRes?.data) ? qlRes.data : []
  }

  // Pull real SenExam submissions belonging ONLY to the current user
  const examIds = quizLinks.map((q) => q.exam_id).filter(Boolean)
  let submissions: any[] = []

  try {
    let query = db
      .from('submissions')
      .select('id, exam_id, score, max_score, correct_count, total_questions, time_spent_seconds, submitted_at, created_at, exams(id, title)')
      .eq('user_id', actor.id)
      .order('created_at', { ascending: false })

    if (examIds.length > 0) {
      query = query.in('exam_id', examIds)
    } else {
      query = query.limit(50)
    }

    const { data } = await query
    submissions = Array.isArray(data) ? data : []
  } catch {
    submissions = []
  }

  const rows: Array<{
    id: string
    title: string
    categoryId: string | null
    dueAt: string | null
    submittedAt: string | null
    status: 'completed' | 'pending'
    score: number | null
    bestScore: number | null
    latestScore: number | null
    maxScore: number
    attemptCount: number
    correctCount: number | null
    totalQuestions: number | null
    timeSpentSeconds: number | null
    sourceType: PortalGradeItemInput['sourceType']
    reviewHref: string | null
  }> = []

  if (quizLinks.length > 0) {
    for (const q of quizLinks) {
      const matching = q.exam_id
        ? submissions.filter((s) => String(s.exam_id) === String(q.exam_id))
        : []
      const scores = matching
        .map((s) => (typeof s.score === 'number' ? s.score : null))
        .filter((v): v is number => v !== null)
      const latest = matching[0] || null
      const maxScore = Number(q.max_score || latest?.max_score || 10)
      rows.push({
        id: q.id,
        title: q.title || q.exams?.title || 'Bài kiểm tra SenExam',
        categoryId: q.category_id || null,
        dueAt: q.due_at || null,
        submittedAt: latest ? latest.submitted_at || latest.created_at : null,
        status: matching.length > 0 && scores.length > 0 ? 'completed' : 'pending',
        score: scores.length > 0 ? Math.max(...scores) : null,
        bestScore: scores.length > 0 ? Math.max(...scores) : null,
        latestScore: latest && typeof latest.score === 'number' ? latest.score : null,
        maxScore,
        attemptCount: matching.length,
        correctCount: latest?.correct_count ?? null,
        totalQuestions: latest?.total_questions ?? null,
        timeSpentSeconds: latest?.time_spent_seconds ?? null,
        sourceType: q.quiz_type === 'practice' ? 'senexam_practice' : 'senexam_exam',
        reviewHref: q.exam_id ? `/new-exams/${q.exam_id}` : q.external_url || null,
      })
    }
  } else {
    // Show user's actual SenExam submissions clearly labeled as SenExam results
    for (const s of submissions) {
      rows.push({
        id: String(s.id),
        title: s.exams?.title || 'Bài làm SenExam',
        categoryId: null,
        dueAt: null,
        submittedAt: s.submitted_at || s.created_at,
        status: typeof s.score === 'number' ? 'completed' : 'pending',
        score: typeof s.score === 'number' ? s.score : null,
        bestScore: typeof s.score === 'number' ? s.score : null,
        latestScore: typeof s.score === 'number' ? s.score : null,
        maxScore: typeof s.max_score === 'number' && s.max_score > 0 ? s.max_score : 10,
        attemptCount: 1,
        correctCount: s.correct_count ?? null,
        totalQuestions: s.total_questions ?? null,
        timeSpentSeconds: s.time_spent_seconds ?? null,
        sourceType: 'senexam_exam',
        reviewHref: s.exam_id ? `/new-exams/${s.exam_id}` : null,
      })
    }
  }

  const summary = computeWeightedGrade(
    rows.map((r) => ({
      id: r.id,
      categoryId: r.categoryId,
      score: r.score,
      maxScore: r.maxScore,
      isGraded: r.status === 'completed' && r.score !== null,
      sourceType: r.sourceType,
    })),
    categories.map((c) => ({ id: c.id, name: c.name, weight: Number(c.weight || 0) }))
  )

  return NextResponse.json({
    categories,
    rows,
    summary,
    note: 'Điểm luyện tập và kiểm tra từ SenExam không phải điểm chính thức của ĐHQGHN. Các bài chưa chấm không bị tính là 0 điểm.',
  })
}
