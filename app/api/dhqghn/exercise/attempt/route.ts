import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getDhqghnActor } from '@/lib/dhqghnAuth'
import {
  gradeExerciseAnswerByOptionId,
  computeNextSrsSchedule,
  computeKnowledgeMasteryStatus,
} from '@/lib/dhqghnUtils'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null)
    const { questionId, selectedAnswer, exerciseSetId = null, timeSpentSec = 0 } = body || {}

    if (!questionId) {
      return NextResponse.json({ error: 'Thiếu mã câu hỏi' }, { status: 400 })
    }

    const db: any = getSupabaseAdmin()
    const actor = await getDhqghnActor(request)

    const { data: question } = await db
      .from('vnu_questions')
      .select('id, subject_id, theory_article_id, question_type, correct_answer_json, explanation_md, distractor_notes_md, key_takeaway, source_citation, status, deleted_at')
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

    // Grade securely by option ID or option_key (resilient to option shuffling)
    const graded = gradeExerciseAnswerByOptionId(question, options || [], selectedAnswer)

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

    // Linked knowledge unit & legal articles
    const [{ data: qkm }, { data: qLegalRefs }] = await Promise.all([
      db
        .from('vnu_question_knowledge_mappings')
        .select('knowledge_unit_id')
        .eq('question_id', question.id)
        .maybeSingle(),
      db
        .from('vnu_legal_references')
        .select('legal_article_id')
        .eq('question_id', question.id),
    ])

    let knowledgeUnit: any = null
    if (qkm?.knowledge_unit_id) {
      const { data: ku } = await db
        .from('vnu_knowledge_units')
        .select('id, title')
        .eq('id', qkm.knowledge_unit_id)
        .maybeSingle()
      knowledgeUnit = ku
    }

    const legalArticleIds = Array.from(new Set((qLegalRefs || []).map((r: any) => r.legal_article_id)))
    const { data: legalArticles } = legalArticleIds.length
      ? await db
          .from('vnu_legal_articles')
          .select('id, cite_key, article_number, article_title')
          .in('id', legalArticleIds)
      : { data: [] }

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

      // Update SRS Review Queue (1-3-7-14 days)
      const { data: existingQueue } = await db
        .from('vnu_review_queue')
        .select('interval_days, repetitions')
        .eq('user_id', actor.id)
        .eq('question_id', question.id)
        .maybeSingle()

      const nextSrs = computeNextSrsSchedule(
        graded.isCorrect,
        existingQueue?.interval_days || 1,
        existingQueue?.repetitions || 0
      )
      await db.from('vnu_review_queue').upsert(
        {
          user_id: actor.id,
          subject_id: question.subject_id,
          knowledge_unit_id: qkm?.knowledge_unit_id || null,
          question_id: question.id,
          interval_days: nextSrs.intervalDays,
          repetitions: nextSrs.repetitions,
          next_review_at: nextSrs.nextReviewAt,
          last_reviewed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,question_id' }
      )

      // Update Knowledge Unit Mastery
      if (qkm?.knowledge_unit_id) {
        const { data: prevMastery } = await db
          .from('vnu_user_mastery')
          .select('*')
          .eq('user_id', actor.id)
          .eq('knowledge_unit_id', qkm.knowledge_unit_id)
          .maybeSingle()

        const nextAttempts = (prevMastery?.attempts_count || 0) + 1
        const nextCorrect = (prevMastery?.correct_count || 0) + (graded.isCorrect ? 1 : 0)
        const nextStreak = graded.isCorrect ? (prevMastery?.streak || 0) + 1 : 0
        const masteryScore = Math.round((nextCorrect / nextAttempts) * 100)
        const nextStatus = computeKnowledgeMasteryStatus({
          hasRead: true,
          attemptsCount: nextAttempts,
          correctCount: nextCorrect,
          streak: nextStreak,
        })

        await db.from('vnu_user_mastery').upsert(
          {
            user_id: actor.id,
            subject_id: question.subject_id,
            knowledge_unit_id: qkm.knowledge_unit_id,
            status: nextStatus,
            attempts_count: nextAttempts,
            correct_count: nextCorrect,
            streak: nextStreak,
            mastery_score: masteryScore,
            last_tested_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,knowledge_unit_id' }
        )
      }

      // Sync Mistake Notebook (`vnu_user_mistakes`)
      if (!graded.isCorrect && !(graded as any).isSelfReview) {
        const { data: prevMistake } = await db
          .from('vnu_user_mistakes')
          .select('id, wrong_count, error_reason')
          .eq('user_id', actor.id)
          .eq('question_id', question.id)
          .maybeSingle()

        await db.from('vnu_user_mistakes').upsert(
          {
            user_id: actor.id,
            subject_id: question.subject_id,
            question_id: question.id,
            knowledge_unit_id: qkm?.knowledge_unit_id || null,
            last_selected_answer_json: selectedAnswer ?? null,
            wrong_count: (prevMistake?.wrong_count || 0) + 1,
            error_reason: prevMistake?.error_reason || 'unknown',
            last_wrong_at: new Date().toISOString(),
            last_reviewed_at: new Date().toISOString(),
            resolved: false,
          },
          { onConflict: 'user_id,question_id' }
        )
      } else if (graded.isCorrect) {
        await db
          .from('vnu_user_mistakes')
          .update({ resolved: true, last_reviewed_at: new Date().toISOString() })
          .eq('user_id', actor.id)
          .eq('question_id', question.id)
      }
    }

    let equivalentQuestionId: string | null = null
    if (qkm?.knowledge_unit_id) {
      const { data: peerRows } = await db
        .from('vnu_question_knowledge_mappings')
        .select('question_id')
        .eq('knowledge_unit_id', qkm.knowledge_unit_id)
        .neq('question_id', question.id)
        .limit(8)
      if (peerRows && peerRows.length > 0) {
        equivalentQuestionId = peerRows[Math.floor(Math.random() * peerRows.length)].question_id
      }
    }

    return NextResponse.json({
      success: true,
      isCorrect: graded.isCorrect,
      isSelfReview: Boolean((graded as any).isSelfReview),
      correctAnswer: graded.correctAnswer,
      correctOptionId: (graded as any).correctOptionId || null,
      correctOptionIds: (graded as any).correctOptionIds || null,
      explanationMd: question.explanation_md || '',
      distractorNotesMd: question.distractor_notes_md || '',
      keyTakeaway: question.key_takeaway || '',
      sourceCitation: question.source_citation || '',
      equivalentQuestionId,
      theoryArticle,
      knowledgeUnit,
      legalArticles: legalArticles || [],
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi chấm đáp án' }, { status: 500 })
  }
}
