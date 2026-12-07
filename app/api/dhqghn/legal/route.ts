import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const citeKey = (searchParams.get('citeKey') || '').trim()
    const articleId = (searchParams.get('articleId') || '').trim()
    const subjectSlug = (searchParams.get('subjectSlug') || '').trim()
    const docIdFilter = (searchParams.get('docId') || '').trim()
    const q = (searchParams.get('q') || '').trim().toLowerCase()

    const db: any = getSupabaseAdmin()

    if (citeKey || articleId) {
      let query = db
        .from('vnu_legal_articles')
        .select('*, document:vnu_legal_documents(*), version:vnu_legal_document_versions(*)')
      query = citeKey ? query.eq('cite_key', citeKey) : query.eq('id', articleId)
      const { data: art, error } = await query.maybeSingle()
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      if (!art) return NextResponse.json({ error: 'Không tìm thấy điều luật' }, { status: 404 })

      const { data: refs } = await db
        .from('vnu_legal_references')
        .select('theory_article_id, question_id, knowledge_unit_id')
        .eq('legal_article_id', art.id)

      const theoryIds = Array.from(new Set((refs || []).map((r: any) => r.theory_article_id).filter(Boolean)))
      const questionIds = Array.from(new Set((refs || []).map((r: any) => r.question_id).filter(Boolean)))

      let relatedLessons: any[] = []
      if (theoryIds.length > 0) {
        const { data: arts } = await db
          .from('vnu_theory_articles')
          .select('id, slug, title, subject_id')
          .in('id', theoryIds)
          .eq('status', 'published')
        const subjIds = Array.from(new Set((arts || []).map((a: any) => a.subject_id)))
        const { data: subjs } = subjIds.length
          ? await db.from('vnu_subjects').select('id, slug').in('id', subjIds)
          : { data: [] }
        const subjSlugById: Record<string, string> = {}
        for (const s of subjs || []) subjSlugById[s.id] = s.slug
        relatedLessons = (arts || []).map((a: any) => ({
          id: a.id,
          title: a.title,
          href: `/dhqghn-dashboard/theory/${subjSlugById[a.subject_id] || 'pldc'}/${a.slug}`,
        }))
      }

      return NextResponse.json({
        success: true,
        article: art,
        relatedLessons,
        relatedQuestionCount: questionIds.length,
      })
    }

    let subjectId = ''
    if (subjectSlug) {
      const { data: subj } = await db
        .from('vnu_subjects')
        .select('id, slug, name, short_name')
        .eq('slug', subjectSlug)
        .maybeSingle()
      if (subj) subjectId = subj.id
    }

    let docQuery = db.from('vnu_legal_documents').select('*').eq('status', 'published').order('code', { ascending: true })
    if (subjectId) docQuery = docQuery.or(`subject_id.eq.${subjectId},subject_id.is.null`)
    const { data: docs } = await docQuery

    const docIds = (docs || []).map((d: any) => d.id)
    const { data: versions } = docIds.length
      ? await db.from('vnu_legal_document_versions').select('*').in('document_id', docIds)
      : { data: [] }

    let artQuery = db
      .from('vnu_legal_articles')
      .select('*, document:vnu_legal_documents(id, code, title, short_title, official_source_url), version:vnu_legal_document_versions(id, version_label, effective_status, diff_warning)')
      .order('cite_key', { ascending: true })
    if (docIdFilter) artQuery = artQuery.eq('document_id', docIdFilter)
    else if (docIds.length > 0) artQuery = artQuery.in('document_id', docIds)

    const { data: articles } = await artQuery

    let filtered = articles || []
    if (q) {
      filtered = filtered.filter((a: any) =>
        `${a.article_number} ${a.article_title} ${a.study_explanation} ${a.full_text} ${a.document?.title || ''} ${a.document?.code || ''}`
          .toLowerCase()
          .includes(q)
      )
    }

    return NextResponse.json({
      success: true,
      documents: docs || [],
      versions: versions || [],
      articles: filtered,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tra cứu thư viện pháp luật' }, { status: 500 })
  }
}
