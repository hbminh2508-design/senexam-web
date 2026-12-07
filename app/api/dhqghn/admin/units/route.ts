import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { logDhqghnAudit, requireDhqghnRole } from '@/lib/dhqghnAuth'
import { slugifyVi, VNU_CONTENT_STATUSES, canPublishContent } from '@/lib/dhqghnUtils'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })

    const { searchParams } = new URL(request.url)
    const subjectId = searchParams.get('subjectId') || ''
    const db: any = getSupabaseAdmin()

    let query = db
      .from('vnu_units')
      .select('*')
      .is('deleted_at', null)
      .order('sort_order', { ascending: true })
    if (subjectId) query = query.eq('subject_id', subjectId)

    const { data, error } = await query
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, units: data || [] })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải đơn vị nội dung' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền tạo đơn vị nội dung' }, { status: 403 })

    const body = await request.json().catch(() => null)
    const {
      subjectId,
      parentId = null,
      title,
      slug,
      unitType = 'chapter',
      description = '',
      sortOrder = 0,
      status = 'published',
    } = body || {}

    if (!subjectId || !title) {
      return NextResponse.json({ error: 'Thiếu subjectId hoặc tiêu đề đơn vị' }, { status: 400 })
    }

    const finalSlug = slugifyVi(slug || title)
    const finalStatus =
      status === 'published' && !canPublishContent(actor.role)
        ? 'in_review'
        : VNU_CONTENT_STATUSES.includes(status)
        ? status
        : 'draft'

    const db: any = getSupabaseAdmin()
    const { data, error } = await db
      .from('vnu_units')
      .insert({
        subject_id: subjectId,
        parent_id: parentId || null,
        slug: finalSlug,
        title: String(title).trim(),
        unit_type: String(unitType || 'chapter'),
        description: String(description || '').trim(),
        sort_order: Number(sortOrder) || 0,
        status: finalStatus,
      })
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'create', 'unit', data.id, { subjectId, title })
    return NextResponse.json({ success: true, unit: data })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tạo đơn vị nội dung' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền sửa' }, { status: 403 })

    const body = await request.json().catch(() => null)
    const { id, ...updates } = body || {}
    if (!id) return NextResponse.json({ error: 'Thiếu id đơn vị' }, { status: 400 })

    const payload: Record<string, any> = { updated_at: new Date().toISOString() }
    if (updates.title !== undefined) payload.title = String(updates.title).trim()
    if (updates.slug !== undefined) payload.slug = slugifyVi(updates.slug)
    if (updates.parentId !== undefined) payload.parent_id = updates.parentId || null
    if (updates.unitType !== undefined) payload.unit_type = String(updates.unitType)
    if (updates.description !== undefined) payload.description = String(updates.description)
    if (updates.sortOrder !== undefined) payload.sort_order = Number(updates.sortOrder) || 0
    if (updates.status !== undefined && VNU_CONTENT_STATUSES.includes(updates.status)) {
      payload.status = updates.status
    }

    const db: any = getSupabaseAdmin()
    const { data, error } = await db
      .from('vnu_units')
      .update(payload)
      .eq('id', id)
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'update', 'unit', id, payload)
    return NextResponse.json({ success: true, unit: data })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi cập nhật đơn vị' }, { status: 500 })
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
      .from('vnu_units')
      .update({ deleted_at: new Date().toISOString(), status: 'archived' })
      .eq('id', id)

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'soft_delete', 'unit', id)
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi xóa đơn vị' }, { status: 500 })
  }
}
