import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getDhqghnActor } from '@/lib/dhqghnAuth'
import { gradeExerciseAnswer } from '@/lib/dhqghnUtils'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}))
    const { questionId, selectedAnswer, exerciseSetId = null, timeSpentSec = 0 } = body || {}

    if (!questionId) {
      return NextResponse.json({ error: 'Thiếu mã câu hỏi' }, { status: 400 })
    }

    const db: any = getSupabaseAdmin()
    const actor = await getDhqghnActor(request)

    const { data: question } = await db
      .from('vnu_questions')
      .select('id, subject_id, theory_article_id, question_type, correct_answer_json, explanation_md, distractor_notes_md, status, deleted_at')
      .eq('id', questionId)
      .is('deleted_at', null)
      .eq('status', 'published')
      .maybeSingle()

    if (!question) {
      return NextResponse.json({ error: 'Không tìm thấy câu hỏi đã xuất bản' }, { status: 404 })
    }

    const { data: options } = await db
      .from('vnu_question_options')
      .select('id, option_key, content_md, is_correct, sort_order')
      .eq('question_id', question.id)
      .order('sort_order', { ascending: true })

    const graded = gradeExerciseAnswer(question, options || [], selectedAnswer)

    let theoryArticle: any = null
    if (question.theory_article_id) {
      const [{ data: art }, { data: subj }] = await Promise.all([
        db
          .from('vnu_theory_articles')
          .select('id, slug, title')
          .eq('id', question.theory_article_id)
          .eq('status', 'published')
          .maybeSingle(),
        db
          .from('vnu_subjects')
          .select('slug')
          .eq('id', question.subject_id)
          .maybeSingle(),
      ])
      if (art && subj) {
        theoryArticle = {
          id: art.id,
          title: art.title,
          href: `/dhqghn-dashboard/theory/${subj.slug}/${art.slug}`,
        }
      }
    }

    if (actor) {
      await db.from('vnu_user_attempts').insert({
        user_id: actor.id,
        subject_id: question.subject_id,
        question_id: question.id,
        exercise_set_id: exerciseSetId || null,
        selected_answer_json: selectedAnswer ?? null,
        is_correct: graded.isCorrect,
        time_spent_sec: Math.max(0, Math.min(Number(timeSpentSec) || 0, 3600)),
      })
    }

    return NextResponse.json({
      success: true,
      isCorrect: graded.isCorrect,
      isSelfReview: Boolean((graded as any).isSelfReview),
      correctAnswer: graded.correctAnswer,
      explanationMd: question.explanation_md || '',
      distractorNotesMd: question.distractor_notes_md || '',
      theoryArticle,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi chấm đáp án' }, { status: 500 })
  }
}
