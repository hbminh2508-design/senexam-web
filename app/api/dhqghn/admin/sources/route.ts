import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { logDhqghnAudit, requireDhqghnRole } from '@/lib/dhqghnAuth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })

    const { searchParams } = new URL(request.url)
    const subjectId = searchParams.get('subjectId') || ''
    const db: any = getSupabaseAdmin()

    let query = db.from('vnu_sources').select('*').order('created_at', { ascending: false })
    if (subjectId) query = query.eq('subject_id', subjectId)

    const { data, error } = await query
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, sources: data || [] })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải nguồn tài liệu' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền tạo nguồn tài liệu' }, { status: 403 })

    const body = await request.json().catch(() => null)
    const {
      subjectId = null,
      title,
      authorOrOrg = '',
      publishedYear = null,
      urlOrFile = '',
      knowledgeScope = '',
      verificationStatus = 'unverified',
      licenseNote = '',
    } = body || {}

    if (!title) return NextResponse.json({ error: 'Thiếu tên tài liệu nguồn' }, { status: 400 })

    const validVerif = ['unverified', 'verified', 'official_syllabus', 'editorial'].includes(verificationStatus)
      ? verificationStatus
      : 'unverified'

    const db: any = getSupabaseAdmin()
    const { data, error } = await db
      .from('vnu_sources')
      .insert({
        subject_id: subjectId || null,
        title: String(title).trim(),
        author_or_org: String(authorOrOrg || '').trim(),
        published_year: publishedYear ? Number(publishedYear) : null,
        url_or_file: String(urlOrFile || '').trim(),
        knowledge_scope: String(knowledgeScope || '').trim(),
        verification_status: validVerif,
        license_note: String(licenseNote || '').trim(),
        created_by: actor.id,
      })
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'create', 'source', data.id, { title: data.title })
    return NextResponse.json({ success: true, source: data })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tạo nguồn tài liệu' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'admin')
    if (!actor) return NextResponse.json({ error: 'Chỉ Admin mới có quyền xóa nguồn' }, { status: 403 })

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id') || ''
    if (!id) return NextResponse.json({ error: 'Thiếu id' }, { status: 400 })

    const db: any = getSupabaseAdmin()
    const { error } = await db.from('vnu_sources').delete().eq('id', id)
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'delete', 'source', id)
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi xóa nguồn' }, { status: 500 })
  }
}
