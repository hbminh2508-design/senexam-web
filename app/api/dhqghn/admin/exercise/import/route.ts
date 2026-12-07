import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { logDhqghnAudit, requireDhqghnRole } from '@/lib/dhqghnAuth'
import { parseBulkQuestions, canPublishContent } from '@/lib/dhqghnUtils'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền nhập câu hỏi' }, { status: 403 })

    const body = await request.json().catch(() => null)
    const {
      subjectId,
      unitId = null,
      format = 'json',
      raw = '',
      dryRun = true,
      skipDuplicates = true,
      targetStatus = 'draft',
    } = body || {}

    if (!subjectId) {
      return NextResponse.json({ error: 'Vui lòng chọn học phần trước khi nhập câu hỏi' }, { status: 400 })
    }

    const parsed = parseBulkQuestions(raw, format)
    const db: any = getSupabaseAdmin()

    const hashes = parsed.items.map((i: any) => i.content_hash).filter(Boolean)
    let existingHashSet = new Set<string>()
    if (hashes.length > 0) {
      const { data: existingRows } = await db
        .from('vnu_questions')
        .select('content_hash')
        .eq('subject_id', subjectId)
        .is('deleted_at', null)
        .in('content_hash', hashes)
      existingHashSet = new Set((existingRows || []).map((r: any) => r.content_hash))
    }

    const previewItems = parsed.items.map((item: any) => ({
      ...item,
      is_db_duplicate: existingHashSet.has(item.content_hash),
    }))

    if (dryRun) {
      return NextResponse.json({
        success: true,
        dryRun: true,
        validCount: previewItems.length,
        duplicateCount: previewItems.filter((i: any) => i.is_batch_duplicate || i.is_db_duplicate).length,
        errors: parsed.errors,
        previewItems: previewItems.slice(0, 50),
      })
    }

    if (parsed.errors.length > 0 && previewItems.length === 0) {
      return NextResponse.json({ error: 'Không có câu hỏi hợp lệ để nhập', errors: parsed.errors }, { status: 400 })
    }

    const toInsert = previewItems.filter((item: any) =>
      skipDuplicates ? !item.is_batch_duplicate && !item.is_db_duplicate : true
    )

    const finalStatus =
      targetStatus === 'published' && canPublishContent(actor.role) ? 'published' : 'draft'

    let insertedCount = 0
    for (const item of toInsert) {
      const { data: qRow, error: qErr } = await db
        .from('vnu_questions')
        .insert({
          subject_id: subjectId,
          unit_id: unitId || null,
          question_type: item.question_type,
          stem_md: item.stem_md,
          image_url: item.image_url || '',
          correct_answer_json: item.correct_answer_json,
          explanation_md: item.explanation_md || '',
          distractor_notes_md: item.distractor_notes_md || '',
          difficulty: item.difficulty,
          tags: item.tags,
          content_hash: item.content_hash,
          status: finalStatus,
          author_id: actor.id,
        })
        .select('id')
        .single()

      if (!qErr && qRow) {
        insertedCount++
        if (Array.isArray(item.options) && item.options.length > 0) {
          await db.from('vnu_question_options').insert(
            item.options.map((o: any) => ({
              question_id: qRow.id,
              option_key: o.option_key,
              content_md: o.content_md,
              is_correct: Boolean(o.is_correct),
              sort_order: o.sort_order,
            }))
          )
        }
      }
    }

    await logDhqghnAudit(actor, 'bulk_import', 'question', subjectId, {
      insertedCount,
      skippedDuplicates: previewItems.length - toInsert.length,
    })

    return NextResponse.json({
      success: true,
      dryRun: false,
      insertedCount,
      skippedCount: previewItems.length - toInsert.length,
      errors: parsed.errors,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi nhập hàng loạt câu hỏi' }, { status: 500 })
  }
}
