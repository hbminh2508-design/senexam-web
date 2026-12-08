import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { scoreVietnameseSearchMatch, slugifyVi } from '@/lib/dhqghnUtils'

export const dynamic = 'force-dynamic'

function buildSnippet(text: string, query: string): string {
  const clean = String(text || '')
    .replace(/\[([^\]]+)\]\(#law:[^)]+\)/g, '$1')
    .replace(/[#>*`|_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (clean.length <= 220) return clean
  const idx = clean.toLowerCase().indexOf(query.toLowerCase())
  if (idx < 0) return `${clean.slice(0, 210)}...`
  const start = Math.max(0, idx - 60)
  return `${start > 0 ? '...' : ''}${clean.slice(start, start + 220)}${start + 220 < clean.length ? '...' : ''}`
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const q = (searchParams.get('q') || '').trim()
    const subjectSlug = (searchParams.get('subjectSlug') || 'pldc').trim()

    if (!q || q.length < 2) {
      return NextResponse.json({
        success: true,
        query: q,
        theoryResults: [],
        knowledgeUnitResults: [],
        legalResults: [],
        questionResults: [],
      })
    }

    const db: any = getSupabaseAdmin()
    const { data: subject } = await db
      .from('vnu_subjects')
      .select('id, slug, name, short_name')
      .eq('slug', subjectSlug)
      .maybeSingle()

    if (!subject) {
      return NextResponse.json({ error: 'Không tìm thấy học phần' }, { status: 404 })
    }

    const [{ data: articles }, { data: kus }, { data: legalDocs }, { data: legalArts }, { data: questions }] =
      await Promise.all([
        db
          .from('vnu_theory_articles')
          .select('id, slug, title, summary, content_md, unit_id')
          .eq('subject_id', subject.id)
          .eq('status', 'published')
          .is('deleted_at', null),
        db
          .from('vnu_knowledge_units')
          .select('id, slug, title, summary, unit_id')
          .eq('subject_id', subject.id)
          .eq('status', 'published')
          .is('deleted_at', null),
        db.from('vnu_legal_documents').select('id, short_title').eq('status', 'published'),
        db.from('vnu_legal_articles').select('id, cite_key, article_number, article_title, study_explanation, document_id'),
        db
          .from('vnu_questions')
          .select('id, stem_md, explanation_md, key_takeaway, unit_id, cognitive_level, difficulty')
          .eq('subject_id', subject.id)
          .eq('status', 'published')
          .is('deleted_at', null),
      ])

    const docMap = Object.fromEntries((legalDocs || []).map((d: any) => [d.id, d.short_title]))

    // 1. Search Theory Sections & Paragraphs (heading-aware so clicking jumps right to the H2 anchor)
    const theoryResults: any[] = []
    for (const art of articles || []) {
      const blocks = String(art.content_md || '').split(/\n(?=##\s+)/)
      for (const blk of blocks) {
        const headingMatch = blk.match(/^##\s+(.+)$/m)
        const heading = headingMatch ? headingMatch[1].trim() : art.title
        const headingId = headingMatch ? slugifyVi(heading) : ''
        const score = scoreVietnameseSearchMatch(`${art.title} ${heading} ${blk}`, q)
        if (score >= 30) {
          theoryResults.push({
            id: `${art.id}-${headingId || 'top'}`,
            score,
            lessonTitle: art.title,
            sectionTitle: heading,
            snippet: buildSnippet(blk.replace(/^##\s+.+$/m, ''), q),
            href: `/dhqghn-dashboard/theory/${subject.slug}/${art.slug}?q=${encodeURIComponent(q)}${
              headingId ? `#${headingId}` : ''
            }`,
          })
        }
      }
    }
    theoryResults.sort((a, b) => b.score - a.score)

    // 2. Knowledge Units
    const knowledgeUnitResults = (kus || [])
      .map((ku: any) => {
        const score = scoreVietnameseSearchMatch(`${ku.title} ${ku.summary || ''}`, q)
        return {
          id: ku.id,
          score,
          title: ku.title,
          summary: ku.summary,
          href: `/dhqghn-dashboard/exercise/${subject.slug}?ku=${ku.id}`,
        }
      })
      .filter((x: any) => x.score >= 30)
      .sort((a: any, b: any) => b.score - a.score)

    // 3. Legal Articles
    const legalResults = (legalArts || [])
      .map((la: any) => {
        const docTitle = docMap[la.document_id] || ''
        const score = scoreVietnameseSearchMatch(
          `${la.article_number} ${docTitle} ${la.article_title} ${la.study_explanation}`,
          q
        )
        return {
          id: la.id,
          score,
          citeKey: la.cite_key,
          articleNumber: la.article_number,
          articleTitle: la.article_title,
          docTitle,
          explanation: la.study_explanation,
        }
      })
      .filter((x: any) => x.score >= 30)
      .sort((a: any, b: any) => b.score - a.score)

    // 4. Questions
    const questionResults = (questions || [])
      .map((item: any) => {
        const score = scoreVietnameseSearchMatch(
          `${item.stem_md} ${item.key_takeaway || ''} ${item.explanation_md || ''}`,
          q
        )
        return {
          id: item.id,
          score,
          stem: buildSnippet(item.stem_md, q),
          cognitiveLevel: item.cognitive_level,
          difficulty: item.difficulty,
          href: `/dhqghn-dashboard/exercise/${subject.slug}?questionId=${item.id}`,
        }
      })
      .filter((x: any) => x.score >= 35)
      .sort((a: any, b: any) => b.score - a.score)

    return NextResponse.json({
      success: true,
      query: q,
      theoryResults: theoryResults.slice(0, 15),
      knowledgeUnitResults: knowledgeUnitResults.slice(0, 12),
      legalResults: legalResults.slice(0, 12),
      questionResults: questionResults.slice(0, 15),
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tìm kiếm kiến thức' }, { status: 500 })
  }
}
