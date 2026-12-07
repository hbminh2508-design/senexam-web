import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { logDhqghnAudit, requireDhqghnRole } from '@/lib/dhqghnAuth'
import { slugifyVi, sanitizeTheoryHtml, VNU_CONTENT_STATUSES, canPublishContent } from '@/lib/dhqghnUtils'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })

    const { searchParams } = new URL(request.url)
    const subjectId = searchParams.get('subjectId') || ''
    const status = searchParams.get('status') || ''

    const db: any = getSupabaseAdmin()
    let query = db
      .from('vnu_theory_articles')
      .select('*')
      .is('deleted_at', null)
      .order('sort_order', { ascending: true })
      .order('updated_at', { ascending: false })

    if (subjectId) query = query.eq('subject_id', subjectId)
    if (status) query = query.eq('status', status)

    const { data, error } = await query
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, articles: data || [] })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải danh sách bài lý thuyết' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền soạn bài lý thuyết' }, { status: 403 })

    const body = await request.json().catch(() => null)
    const {
      subjectId,
      unitId = null,
      title,
      slug,
      summary = '',
      contentMd = '',
      blocksJson = [],
      editorialHighlights = [],
      attachments = [],
      sourceIds = [],
      readingTimeMinutes = 5,
      status = 'draft',
      sortOrder = 0,
      duplicateFromId = '',
    } = body || {}

    const db: any = getSupabaseAdmin()

    if (duplicateFromId) {
      const { data: srcArt } = await db
        .from('vnu_theory_articles')
        .select('*')
        .eq('id', duplicateFromId)
        .maybeSingle()

      if (!srcArt) return NextResponse.json({ error: 'Không tìm thấy bài viết gốc để nhân bản' }, { status: 404 })

      const newSlug = `${srcArt.slug}-copy-${Date.now().toString(36)}`
      const { data: dup, error: dupErr } = await db
        .from('vnu_theory_articles')
        .insert({
          subject_id: srcArt.subject_id,
          unit_id: srcArt.unit_id,
          slug: newSlug,
          title: `${srcArt.title} (Bản sao)`,
          summary: srcArt.summary,
          content_md: srcArt.content_md,
          blocks_json: srcArt.blocks_json,
          editorial_highlights: srcArt.editorial_highlights,
          attachments: srcArt.attachments,
          source_ids: srcArt.source_ids,
          reading_time_minutes: srcArt.reading_time_minutes,
          status: 'draft',
          sort_order: (srcArt.sort_order || 0) + 1,
          author_id: actor.id,
        })
        .select()
        .single()

      if (dupErr) return NextResponse.json({ error: dupErr.message }, { status: 400 })
      await logDhqghnAudit(actor, 'duplicate', 'theory_article', dup.id, { from: duplicateFromId })
      return NextResponse.json({ success: true, article: dup })
    }

    if (!subjectId || !title) {
      return NextResponse.json({ error: 'Thiếu học phần hoặc tiêu đề bài lý thuyết' }, { status: 400 })
    }

    const finalSlug = slugifyVi(slug || title)
    if (!finalSlug) return NextResponse.json({ error: 'Slug bài viết không hợp lệ' }, { status: 400 })

    const requestedStatus = VNU_CONTENT_STATUSES.includes(status) ? status : 'draft'
    const finalStatus =
      requestedStatus === 'published' && !canPublishContent(actor.role)
        ? 'in_review'
        : requestedStatus

    const { data, error } = await db
      .from('vnu_theory_articles')
      .insert({
        subject_id: subjectId,
        unit_id: unitId || null,
        slug: finalSlug,
        title: String(title).trim(),
        summary: String(summary || '').trim(),
        content_md: sanitizeTheoryHtml(String(contentMd || '')),
        blocks_json: Array.isArray(blocksJson) ? blocksJson : [],
        editorial_highlights: Array.isArray(editorialHighlights) ? editorialHighlights : [],
        attachments: Array.isArray(attachments) ? attachments : [],
        source_ids: Array.isArray(sourceIds) ? sourceIds : [],
        reading_time_minutes: Math.max(1, Number(readingTimeMinutes) || 5),
        status: finalStatus,
        sort_order: Number(sortOrder) || 0,
        author_id: actor.id,
        published_at: finalStatus === 'published' ? new Date().toISOString() : null,
      })
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'create', 'theory_article', data.id, { title: data.title, status: finalStatus })
    return NextResponse.json({ success: true, article: data })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tạo bài lý thuyết' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền sửa bài lý thuyết' }, { status: 403 })

    const body = await request.json().catch(() => null)
    const { id, ...updates } = body || {}
    if (!id) return NextResponse.json({ error: 'Thiếu id bài viết' }, { status: 400 })

    const db: any = getSupabaseAdmin()
    const { data: current } = await db
      .from('vnu_theory_articles')
      .select('version, status')
      .eq('id', id)
      .maybeSingle()

    const payload: Record<string, any> = {
      updated_at: new Date().toISOString(),
      version: (current?.version || 1) + 1,
    }

    if (updates.subjectId !== undefined) payload.subject_id = updates.subjectId
    if (updates.unitId !== undefined) payload.unit_id = updates.unitId || null
    if (updates.title !== undefined) payload.title = String(updates.title).trim()
    if (updates.slug !== undefined) payload.slug = slugifyVi(updates.slug)
    if (updates.summary !== undefined) payload.summary = String(updates.summary || '').trim()
    if (updates.contentMd !== undefined) payload.content_md = sanitizeTheoryHtml(String(updates.contentMd || ''))
    if (updates.blocksJson !== undefined) payload.blocks_json = updates.blocksJson
    if (updates.editorialHighlights !== undefined) payload.editorial_highlights = updates.editorialHighlights
    if (updates.attachments !== undefined) payload.attachments = updates.attachments
    if (updates.sourceIds !== undefined) payload.source_ids = updates.sourceIds
    if (updates.readingTimeMinutes !== undefined) {
      payload.reading_time_minutes = Math.max(1, Number(updates.readingTimeMinutes) || 5)
    }
    if (updates.sortOrder !== undefined) payload.sort_order = Number(updates.sortOrder) || 0

    if (updates.status !== undefined && VNU_CONTENT_STATUSES.includes(updates.status)) {
      if (['published', 'hidden', 'archived'].includes(updates.status) && !canPublishContent(actor.role)) {
        return NextResponse.json(
          { error: 'Chỉ Admin trở lên mới có quyền xuất bản, ẩn hoặc lưu trữ bài viết' },
          { status: 403 }
        )
      }
      payload.status = updates.status
      if (updates.status === 'published' && current?.status !== 'published') {
        payload.published_at = new Date().toISOString()
      }
    }

    const { data, error } = await db
      .from('vnu_theory_articles')
      .update(payload)
      .eq('id', id)
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'update', 'theory_article', id, { status: payload.status || current?.status })
    return NextResponse.json({ success: true, article: data })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi cập nhật bài lý thuyết' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'admin')
    if (!actor) return NextResponse.json({ error: 'Chỉ Admin mới có quyền xóa bài viết' }, { status: 403 })

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id') || ''
    if (!id) return NextResponse.json({ error: 'Thiếu id' }, { status: 400 })

    const db: any = getSupabaseAdmin()
    const { error } = await db
      .from('vnu_theory_articles')
      .update({ deleted_at: new Date().toISOString(), status: 'archived' })
      .eq('id', id)

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'soft_delete', 'theory_article', id)
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi xóa bài viết' }, { status: 500 })
  }
}
