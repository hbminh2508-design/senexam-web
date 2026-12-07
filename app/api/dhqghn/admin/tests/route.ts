import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { logDhqghnAudit, requireDhqghnRole } from '@/lib/dhqghnAuth'
import {
  validateSafeRedirectUrl,
  VNU_SUBJECT_STATUSES,
  VNU_TEST_TYPES,
  canPublishContent,
} from '@/lib/dhqghnUtils'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })

    const { searchParams } = new URL(request.url)
    const subjectId = searchParams.get('subjectId') || ''
    const db: any = getSupabaseAdmin()

    let query = db
      .from('vnu_tests')
      .select('*')
      .is('deleted_at', null)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })
    if (subjectId) query = query.eq('subject_id', subjectId)

    const { data, error } = await query
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, tests: data || [] })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải danh mục đề thi' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền tạo danh mục đề thi' }, { status: 403 })

    const body = await request.json().catch(() => null)
    const {
      subjectId,
      title,
      testType = 'practice',
      questionCount = 0,
      durationMinutes = 45,
      sourceLabel = '',
      description = '',
      examId = '',
      externalUrl = '',
      buttonLabel = 'Làm bài',
      status = 'draft',
      sortOrder = 0,
    } = body || {}

    if (!subjectId || !title) {
      return NextResponse.json({ error: 'Thiếu học phần hoặc tên đề kiểm tra' }, { status: 400 })
    }
    if (externalUrl) {
      const check = validateSafeRedirectUrl(externalUrl)
      if (!check.valid) {
        return NextResponse.json({ error: check.reason || 'URL ngoài không hợp lệ' }, { status: 400 })
      }
    }

    const requestedStatus = VNU_SUBJECT_STATUSES.includes(status) ? status : 'draft'
    const finalStatus =
      requestedStatus === 'published' && !canPublishContent(actor.role)
        ? 'in_review'
        : requestedStatus

    const db: any = getSupabaseAdmin()
    const { data, error } = await db
      .from('vnu_tests')
      .insert({
        subject_id: subjectId,
        title: String(title).trim(),
        test_type: VNU_TEST_TYPES.includes(testType) ? testType : 'practice',
        question_count: Math.max(0, Number(questionCount) || 0),
        duration_minutes: Math.max(1, Number(durationMinutes) || 45),
        source_label: String(sourceLabel || '').trim(),
        description: String(description || '').trim(),
        exam_id: String(examId || '').trim(),
        external_url: String(externalUrl || '').trim(),
        button_label: String(buttonLabel || 'Làm bài').trim(),
        status: finalStatus,
        sort_order: Number(sortOrder) || 0,
        created_by: actor.id,
      })
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'create', 'test', data.id, { title: data.title, examId })
    return NextResponse.json({ success: true, test: data })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tạo đề kiểm tra' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền sửa đề kiểm tra' }, { status: 403 })

    const body = await request.json().catch(() => null)
    const { id, ...updates } = body || {}
    if (!id) return NextResponse.json({ error: 'Thiếu id' }, { status: 400 })

    const payload: Record<string, any> = { updated_at: new Date().toISOString() }
    if (updates.subjectId !== undefined) payload.subject_id = updates.subjectId
    if (updates.title !== undefined) payload.title = String(updates.title).trim()
    if (updates.testType !== undefined && VNU_TEST_TYPES.includes(updates.testType)) {
      payload.test_type = updates.testType
    }
    if (updates.questionCount !== undefined) payload.question_count = Math.max(0, Number(updates.questionCount) || 0)
    if (updates.durationMinutes !== undefined) payload.duration_minutes = Math.max(1, Number(updates.durationMinutes) || 45)
    if (updates.sourceLabel !== undefined) payload.source_label = String(updates.sourceLabel || '').trim()
    if (updates.description !== undefined) payload.description = String(updates.description || '').trim()
    if (updates.examId !== undefined) payload.exam_id = String(updates.examId || '').trim()
    if (updates.externalUrl !== undefined) {
      if (updates.externalUrl) {
        const check = validateSafeRedirectUrl(updates.externalUrl)
        if (!check.valid) return NextResponse.json({ error: check.reason }, { status: 400 })
      }
      payload.external_url = String(updates.externalUrl || '').trim()
    }
    if (updates.buttonLabel !== undefined) payload.button_label = String(updates.buttonLabel || 'Làm bài').trim()
    if (updates.sortOrder !== undefined) payload.sort_order = Number(updates.sortOrder) || 0
    if (updates.status !== undefined && VNU_SUBJECT_STATUSES.includes(updates.status)) {
      if (['published', 'hidden', 'archived'].includes(updates.status) && !canPublishContent(actor.role)) {
        return NextResponse.json({ error: 'Chỉ Admin mới có quyền xuất bản hoặc ẩn đề thi' }, { status: 403 })
      }
      payload.status = updates.status
    }

    const db: any = getSupabaseAdmin()
    const { data, error } = await db
      .from('vnu_tests')
      .update(payload)
      .eq('id', id)
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'update', 'test', id, { status: payload.status })
    return NextResponse.json({ success: true, test: data })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi cập nhật đề kiểm tra' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'admin')
    if (!actor) return NextResponse.json({ error: 'Chỉ Admin mới có quyền xóa' }, { status: 403 })

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id') || ''
    if (!id) return NextResponse.json({ error: 'Thiếu id' }, { status: 400 })

    const db: any = getSupabaseAdmin()
    const { error } = await db
      .from('vnu_tests')
      .update({ deleted_at: new Date().toISOString(), status: 'archived' })
      .eq('id', id)

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'soft_delete', 'test', id)
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi xóa đề kiểm tra' }, { status: 500 })
  }
}
