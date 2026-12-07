import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { logDhqghnAudit, requireDhqghnRole } from '@/lib/dhqghnAuth'
import { slugifyVi, VNU_SUBJECT_STATUSES, canPublishContent } from '@/lib/dhqghnUtils'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })

    const db: any = getSupabaseAdmin()
    const [{ data: subjects }, { data: units }] = await Promise.all([
      db
        .from('vnu_subjects')
        .select('*')
        .is('deleted_at', null)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      db
        .from('vnu_units')
        .select('*')
        .is('deleted_at', null)
        .order('sort_order', { ascending: true }),
    ])

    return NextResponse.json({
      success: true,
      subjects: subjects || [],
      units: units || [],
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải học phần' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền tạo học phần' }, { status: 403 })

    const body = await request.json().catch(() => null)
    const {
      name,
      shortName,
      code = '',
      slug,
      icon = 'book',
      thumbnailUrl = '',
      description = '',
      unitLabel = 'Chương',
      status = 'draft',
      enableTheory = true,
      enableExercise = true,
      enableTest = true,
      sortOrder = 0,
    } = body || {}

    if (!name || !shortName) {
      return NextResponse.json({ error: 'Tên học phần và tên viết tắt là bắt buộc' }, { status: 400 })
    }

    const finalSlug = slugifyVi(slug || name)
    if (!finalSlug) return NextResponse.json({ error: 'Slug học phần không hợp lệ' }, { status: 400 })

    const requestedStatus = VNU_SUBJECT_STATUSES.includes(status) ? status : 'draft'
    const finalStatus =
      requestedStatus === 'published' && !canPublishContent(actor.role)
        ? 'in_review'
        : requestedStatus

    const db: any = getSupabaseAdmin()
    const { data, error } = await db
      .from('vnu_subjects')
      .insert({
        slug: finalSlug,
        name: String(name).trim(),
        short_name: String(shortName).trim(),
        code: String(code || '').trim(),
        icon: String(icon || 'book').trim(),
        thumbnail_url: String(thumbnailUrl || '').trim(),
        description: String(description || '').trim(),
        unit_label: String(unitLabel || 'Chương').trim(),
        status: finalStatus,
        enable_theory: Boolean(enableTheory),
        enable_exercise: Boolean(enableExercise),
        enable_test: Boolean(enableTest),
        sort_order: Number(sortOrder) || 0,
        created_by: actor.id,
      })
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'create', 'subject', data.id, { slug: data.slug, status: finalStatus })
    return NextResponse.json({ success: true, subject: data })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tạo học phần' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền sửa học phần' }, { status: 403 })

    const body = await request.json().catch(() => null)
    const { id, ...updates } = body || {}
    if (!id) return NextResponse.json({ error: 'Thiếu id học phần' }, { status: 400 })

    const payload: Record<string, any> = { updated_at: new Date().toISOString() }
    if (updates.name !== undefined) payload.name = String(updates.name).trim()
    if (updates.shortName !== undefined) payload.short_name = String(updates.shortName).trim()
    if (updates.code !== undefined) payload.code = String(updates.code).trim()
    if (updates.slug !== undefined) payload.slug = slugifyVi(updates.slug)
    if (updates.icon !== undefined) payload.icon = String(updates.icon).trim()
    if (updates.thumbnailUrl !== undefined) payload.thumbnail_url = String(updates.thumbnailUrl).trim()
    if (updates.description !== undefined) payload.description = String(updates.description).trim()
    if (updates.unitLabel !== undefined) payload.unit_label = String(updates.unitLabel).trim()
    if (updates.enableTheory !== undefined) payload.enable_theory = Boolean(updates.enableTheory)
    if (updates.enableExercise !== undefined) payload.enable_exercise = Boolean(updates.enableExercise)
    if (updates.enableTest !== undefined) payload.enable_test = Boolean(updates.enableTest)
    if (updates.sortOrder !== undefined) payload.sort_order = Number(updates.sortOrder) || 0
    if (updates.status !== undefined && VNU_SUBJECT_STATUSES.includes(updates.status)) {
      if (['published', 'hidden'].includes(updates.status) && !canPublishContent(actor.role)) {
        return NextResponse.json({ error: 'Chỉ Admin mới có quyền xuất bản hoặc ẩn học phần' }, { status: 403 })
      }
      payload.status = updates.status
    }

    const db: any = getSupabaseAdmin()
    const { data, error } = await db
      .from('vnu_subjects')
      .update(payload)
      .eq('id', id)
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'update', 'subject', id, payload)
    return NextResponse.json({ success: true, subject: data })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi cập nhật học phần' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'admin')
    if (!actor) return NextResponse.json({ error: 'Chỉ Admin mới có quyền xóa học phần' }, { status: 403 })

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id') || ''
    if (!id) return NextResponse.json({ error: 'Thiếu id học phần' }, { status: 400 })

    const db: any = getSupabaseAdmin()
    const { error } = await db
      .from('vnu_subjects')
      .update({ deleted_at: new Date().toISOString(), status: 'archived' })
      .eq('id', id)

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'soft_delete', 'subject', id)
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi xóa học phần' }, { status: 500 })
  }
}
