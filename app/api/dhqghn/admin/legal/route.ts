import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { logDhqghnAudit, requireDhqghnRole } from '@/lib/dhqghnAuth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })

    const db: any = getSupabaseAdmin()
    const [{ data: documents }, { data: versions }, { data: articles }] = await Promise.all([
      db.from('vnu_legal_documents').select('*').order('code', { ascending: true }),
      db.from('vnu_legal_document_versions').select('*').order('created_at', { ascending: false }),
      db.from('vnu_legal_articles').select('*').order('cite_key', { ascending: true }),
    ])

    return NextResponse.json({
      success: true,
      documents: documents || [],
      versions: versions || [],
      articles: articles || [],
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải văn bản pháp luật' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền thêm văn bản/điều luật' }, { status: 403 })

    const body = await request.json().catch(() => null)
    const db: any = getSupabaseAdmin()

    if (body?.kind === 'document') {
      const { code, title, shortTitle = '', subjectId = null, docType = 'law', issuingBody = '', effectiveDate = '', officialSourceUrl = '' } = body
      if (!code || !title) return NextResponse.json({ error: 'Thiếu số hiệu hoặc tên văn bản' }, { status: 400 })
      const { data, error } = await db
        .from('vnu_legal_documents')
        .upsert(
          {
            code: String(code).trim(),
            title: String(title).trim(),
            short_title: String(shortTitle || title).trim(),
            subject_id: subjectId || null,
            doc_type: docType,
            issuing_body: issuingBody,
            effective_date: effectiveDate,
            official_source_url: officialSourceUrl,
          },
          { onConflict: 'code' }
        )
        .select()
        .single()
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      await logDhqghnAudit(actor, 'upsert', 'legal_document', data.id, { code })
      return NextResponse.json({ success: true, document: data })
    }

    if (body?.kind === 'version') {
      const { documentId, versionLabel, effectiveStatus = 'in_force', diffWarning = '', amendmentNote = '' } = body
      if (!documentId || !versionLabel) return NextResponse.json({ error: 'Thiếu thông tin phiên bản' }, { status: 400 })
      const { data, error } = await db
        .from('vnu_legal_document_versions')
        .upsert(
          {
            document_id: documentId,
            version_label: String(versionLabel).trim(),
            effective_status: effectiveStatus,
            diff_warning: diffWarning,
            amendment_note: amendmentNote,
          },
          { onConflict: 'document_id,version_label' }
        )
        .select()
        .single()
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      await logDhqghnAudit(actor, 'upsert', 'legal_version', data.id, { versionLabel })
      return NextResponse.json({ success: true, version: data })
    }

    // Create/Update Article
    const {
      documentId,
      versionId = null,
      citeKey,
      articleNumber,
      articleTitle,
      fullText = '',
      studyExplanation = '',
      verificationStatus = 'needs_verification',
      officialUrl = '',
    } = body || {}

    if (!documentId || !citeKey || !articleNumber || !articleTitle) {
      return NextResponse.json({ error: 'Thiếu thông tin điều luật bắt buộc' }, { status: 400 })
    }

    const { data, error } = await db
      .from('vnu_legal_articles')
      .upsert(
        {
          document_id: documentId,
          version_id: versionId || null,
          cite_key: String(citeKey).trim(),
          article_number: String(articleNumber).trim(),
          article_title: String(articleTitle).trim(),
          full_text: String(fullText || ''),
          study_explanation: String(studyExplanation || ''),
          verification_status: verificationStatus,
          official_url: String(officialUrl || ''),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'cite_key' }
      )
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'upsert', 'legal_article', data.id, { citeKey })
    return NextResponse.json({ success: true, article: data })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi lưu văn bản/điều luật' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'admin')
    if (!actor) return NextResponse.json({ error: 'Chỉ Admin mới có quyền xóa' }, { status: 403 })

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id') || ''
    const kind = searchParams.get('kind') || 'article'
    if (!id) return NextResponse.json({ error: 'Thiếu id' }, { status: 400 })

    const db: any = getSupabaseAdmin()
    const table = kind === 'document' ? 'vnu_legal_documents' : 'vnu_legal_articles'
    const { error } = await db.from(table).delete().eq('id', id)
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'delete', table, id)
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi xóa' }, { status: 500 })
  }
}
