import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { logDhqghnAudit, requireDhqghnRole } from '@/lib/dhqghnAuth'
import {
  computeQuestionHash,
  slugifyVi,
  VNU_CONTENT_STATUSES,
  VNU_DIFFICULTIES,
  VNU_QUESTION_TYPES,
  canPublishContent,
} from '@/lib/dhqghnUtils'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })

    const { searchParams } = new URL(request.url)
    const subjectId = searchParams.get('subjectId') || ''
    const page = Math.max(1, Number(searchParams.get('page')) || 1)
    const limit = Math.min(100, Math.max(10, Number(searchParams.get('limit')) || 25))
    const offset = (page - 1) * limit

    const db: any = getSupabaseAdmin()
    let query = db
      .from('vnu_questions')
      .select('*', { count: 'exact' })
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (subjectId) query = query.eq('subject_id', subjectId)

    const { data: questions, count, error } = await query
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    const qIds = (questions || []).map((q: any) => q.id)
    const optionsMap: Record<string, any[]> = {}
    if (qIds.length > 0) {
      const { data: opts } = await db
        .from('vnu_question_options')
        .select('*')
        .in('question_id', qIds)
        .order('sort_order', { ascending: true })
      for (const o of opts || []) {
        if (!optionsMap[o.question_id]) optionsMap[o.question_id] = []
        optionsMap[o.question_id].push(o)
      }
    }

    let setsQuery = db.from('vnu_exercise_sets').select('*').is('deleted_at', null).order('sort_order', { ascending: true })
    if (subjectId) setsQuery = setsQuery.eq('subject_id', subjectId)
    const { data: exerciseSets } = await setsQuery

    return NextResponse.json({
      success: true,
      questions: (questions || []).map((q: any) => ({ ...q, options: optionsMap[q.id] || [] })),
      total: count || 0,
      page,
      limit,
      exerciseSets: exerciseSets || [],
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải ngân hàng câu hỏi' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền thêm câu hỏi' }, { status: 403 })

    const body = await request.json().catch(() => null)
    const db: any = getSupabaseAdmin()

    // Tạo bộ câu hỏi nếu kind === 'set'
    if (body?.kind === 'set') {
      const { subjectId, unitId = null, title, description = '', questionIds = [] } = body
      if (!subjectId || !title) return NextResponse.json({ error: 'Thiếu học phần hoặc tên bộ câu hỏi' }, { status: 400 })
      const { data: setRow, error: setErr } = await db
        .from('vnu_exercise_sets')
        .insert({
          subject_id: subjectId,
          unit_id: unitId || null,
          slug: `${slugifyVi(title)}-${Date.now().toString(36)}`,
          title: String(title).trim(),
          description: String(description || '').trim(),
          status: canPublishContent(actor.role) ? 'published' : 'in_review',
          created_by: actor.id,
        })
        .select()
        .single()
      if (setErr) return NextResponse.json({ error: setErr.message }, { status: 400 })
      if (Array.isArray(questionIds) && questionIds.length > 0) {
        await db.from('vnu_exercise_set_items').insert(
          questionIds.map((qId: string, idx: number) => ({ set_id: setRow.id, question_id: qId, sort_order: idx }))
        )
      }
      await logDhqghnAudit(actor, 'create', 'exercise_set', setRow.id, { title: setRow.title })
      return NextResponse.json({ success: true, exerciseSet: setRow })
    }

    const {
      subjectId,
      unitId = null,
      theoryArticleId = null,
      questionType = 'single_choice',
      stemMd,
      imageUrl = '',
      options = [],
      correctAnswerJson = null,
      explanationMd = '',
      distractorNotesMd = '',
      difficulty = 'medium',
      tags = [],
      status = 'draft',
    } = body || {}

    if (!subjectId || !stemMd || !String(stemMd).trim()) {
      return NextResponse.json({ error: 'Thiếu học phần hoặc nội dung câu hỏi' }, { status: 400 })
    }
    const qType = VNU_QUESTION_TYPES.includes(questionType) ? questionType : 'single_choice'
    const qDiff = VNU_DIFFICULTIES.includes(difficulty) ? difficulty : 'medium'
    const requestedStatus = VNU_CONTENT_STATUSES.includes(status) ? status : 'draft'
    const finalStatus =
      requestedStatus === 'published' && !canPublishContent(actor.role)
        ? 'in_review'
        : requestedStatus

    const hash = computeQuestionHash(stemMd, options)
    const { data: existingDup } = await db
      .from('vnu_questions')
      .select('id')
      .eq('subject_id', subjectId)
      .eq('content_hash', hash)
      .is('deleted_at', null)
      .maybeSingle()

    const { data: qRow, error: qErr } = await db
      .from('vnu_questions')
      .insert({
        subject_id: subjectId,
        unit_id: unitId || null,
        theory_article_id: theoryArticleId || null,
        question_type: qType,
        stem_md: String(stemMd).trim(),
        image_url: String(imageUrl || '').trim(),
        correct_answer_json: correctAnswerJson,
        explanation_md: String(explanationMd || '').trim(),
        distractor_notes_md: String(distractorNotesMd || '').trim(),
        difficulty: qDiff,
        tags: Array.isArray(tags) ? tags : [],
        content_hash: hash,
        status: finalStatus,
        author_id: actor.id,
      })
      .select()
      .single()

    if (qErr) return NextResponse.json({ error: qErr.message }, { status: 400 })

    if (Array.isArray(options) && options.length > 0) {
      await db.from('vnu_question_options').insert(
        options.map((o: any, idx: number) => ({
          question_id: qRow.id,
          option_key: String(o.option_key || String.fromCharCode(65 + idx)).trim(),
          content_md: String(o.content_md || '').trim(),
          is_correct: Boolean(o.is_correct),
          sort_order: idx,
        }))
      )
    }

    await logDhqghnAudit(actor, 'create', 'question', qRow.id, { qType, status: finalStatus })
    return NextResponse.json({
      success: true,
      question: qRow,
      duplicateWarning: existingDup ? 'Phát hiện câu hỏi có nội dung tương tự đã tồn tại' : null,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tạo câu hỏi' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền sửa câu hỏi' }, { status: 403 })

    const body = await request.json().catch(() => null)
    const { id, options, ...updates } = body || {}
    if (!id) return NextResponse.json({ error: 'Thiếu id câu hỏi' }, { status: 400 })

    const payload: Record<string, any> = { updated_at: new Date().toISOString() }
    if (updates.unitId !== undefined) payload.unit_id = updates.unitId || null
    if (updates.theoryArticleId !== undefined) payload.theory_article_id = updates.theoryArticleId || null
    if (updates.questionType !== undefined && VNU_QUESTION_TYPES.includes(updates.questionType)) {
      payload.question_type = updates.questionType
    }
    if (updates.stemMd !== undefined) payload.stem_md = String(updates.stemMd).trim()
    if (updates.imageUrl !== undefined) payload.image_url = String(updates.imageUrl || '').trim()
    if (updates.correctAnswerJson !== undefined) payload.correct_answer_json = updates.correctAnswerJson
    if (updates.explanationMd !== undefined) payload.explanation_md = String(updates.explanationMd || '').trim()
    if (updates.distractorNotesMd !== undefined) payload.distractor_notes_md = String(updates.distractorNotesMd || '').trim()
    if (updates.difficulty !== undefined && VNU_DIFFICULTIES.includes(updates.difficulty)) {
      payload.difficulty = updates.difficulty
    }
    if (updates.tags !== undefined) payload.tags = updates.tags
    if (updates.status !== undefined && VNU_CONTENT_STATUSES.includes(updates.status)) {
      if (['published', 'hidden', 'archived'].includes(updates.status) && !canPublishContent(actor.role)) {
        return NextResponse.json({ error: 'Chỉ Admin mới có quyền xuất bản/ẩn/lưu trữ câu hỏi' }, { status: 403 })
      }
      payload.status = updates.status
    }
    if (payload.stem_md || options) {
      payload.content_hash = computeQuestionHash(payload.stem_md || '', options || [])
    }

    const db: any = getSupabaseAdmin()
    const { data, error } = await db
      .from('vnu_questions')
      .update(payload)
      .eq('id', id)
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    if (Array.isArray(options)) {
      await db.from('vnu_question_options').delete().eq('question_id', id)
      if (options.length > 0) {
        await db.from('vnu_question_options').insert(
          options.map((o: any, idx: number) => ({
            question_id: id,
            option_key: String(o.option_key || String.fromCharCode(65 + idx)).trim(),
            content_md: String(o.content_md || '').trim(),
            is_correct: Boolean(o.is_correct),
            sort_order: idx,
          }))
        )
      }
    }

    await logDhqghnAudit(actor, 'update', 'question', id, { status: payload.status })
    return NextResponse.json({ success: true, question: data })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi cập nhật câu hỏi' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'admin')
    if (!actor) return NextResponse.json({ error: 'Chỉ Admin mới có quyền xóa câu hỏi' }, { status: 403 })

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id') || ''
    if (!id) return NextResponse.json({ error: 'Thiếu id' }, { status: 400 })

    const db: any = getSupabaseAdmin()
    const { error } = await db
      .from('vnu_questions')
      .update({ deleted_at: new Date().toISOString(), status: 'archived' })
      .eq('id', id)

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'soft_delete', 'question', id)
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi xóa câu hỏi' }, { status: 500 })
  }
}
