import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getDhqghnActor } from '@/lib/dhqghnAuth'
import { sanitizeTheoryHtml, stripQuestionAnswersForStudent } from '@/lib/dhqghnUtils'

export const dynamic = 'force-dynamic'

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string; lessonSlug: string }> }
) {
  try {
    const { slug, lessonSlug } = await context.params
    const db: any = getSupabaseAdmin()
    const actor = await getDhqghnActor(request)

    const { data: subject } = await db
      .from('vnu_subjects')
      .select('id, slug, name, short_name, code, unit_label, status, enable_theory, enable_exercise')
      .eq('slug', slug)
      .is('deleted_at', null)
      .in('status', ['published', 'coming_soon'])
      .maybeSingle()

    if (!subject) {
      return NextResponse.json({ error: 'Không tìm thấy học phần' }, { status: 404 })
    }

    const { data: allArticles } = await db
      .from('vnu_theory_articles')
      .select('id, unit_id, slug, title, sort_order')
      .eq('subject_id', subject.id)
      .is('deleted_at', null)
      .eq('status', 'published')
      .order('sort_order', { ascending: true })

    const { data: article } = await db
      .from('vnu_theory_articles')
      .select('*')
      .eq('subject_id', subject.id)
      .eq('slug', lessonSlug)
      .is('deleted_at', null)
      .eq('status', 'published')
      .maybeSingle()

    if (!article) {
      return NextResponse.json({ error: 'Bài lý thuyết không tồn tại hoặc chưa xuất bản' }, { status: 404 })
    }

    const ordered = allArticles || []
    const currentIdx = ordered.findIndex((a: any) => a.id === article.id)
    const prevArticle = currentIdx > 0 ? ordered[currentIdx - 1] : null
    const nextArticle = currentIdx >= 0 && currentIdx < ordered.length - 1 ? ordered[currentIdx + 1] : null

    let unit = null
    if (article.unit_id) {
      const { data: u } = await db
        .from('vnu_units')
        .select('id, slug, title, unit_type')
        .eq('id', article.unit_id)
        .maybeSingle()
      unit = u
    }

    let sources: any[] = []
    if (Array.isArray(article.source_ids) && article.source_ids.length > 0) {
      const { data: srcData } = await db
        .from('vnu_sources')
        .select('id, title, author_or_org, published_year, url_or_file, verification_status, license_note')
        .in('id', article.source_ids)
      sources = srcData || []
    }

    let progress = null
    let highlights: any[] = []
    let note = null
    let isBookmarked = false

    if (actor) {
      const [{ data: prog }, { data: hl }, { data: nt }, { data: bm }] = await Promise.all([
        db
          .from('vnu_user_progress')
          .select('is_completed, scroll_percent, last_position_json, last_accessed_at')
          .eq('user_id', actor.id)
          .eq('article_id', article.id)
          .maybeSingle(),
        db
          .from('vnu_user_highlights')
          .select('*')
          .eq('user_id', actor.id)
          .eq('article_id', article.id)
          .order('created_at', { ascending: true }),
        db
          .from('vnu_user_notes')
          .select('content, updated_at')
          .eq('user_id', actor.id)
          .eq('article_id', article.id)
          .maybeSingle(),
        db
          .from('vnu_user_bookmarks')
          .select('id')
          .eq('user_id', actor.id)
          .eq('item_type', 'article')
          .eq('item_id', article.id)
          .maybeSingle(),
      ])
      progress = prog || null
      highlights = hl || []
      note = nt || null
      isBookmarked = Boolean(bm)
    }

    const [{ data: edHighlights }, { data: tkmRows }, { data: legalRefs }, { data: objRows }] =
      await Promise.all([
        db
          .from('vnu_editorial_highlights')
          .select('*')
          .eq('theory_article_id', article.id)
          .order('sort_order', { ascending: true }),
        db
          .from('vnu_theory_knowledge_mappings')
          .select('knowledge_unit_id')
          .eq('theory_article_id', article.id),
        db
          .from('vnu_legal_references')
          .select('legal_article_id, citation_label')
          .eq('theory_article_id', article.id),
        article.unit_id
          ? db.from('vnu_learning_objectives').select('*').eq('unit_id', article.unit_id).order('sort_order', { ascending: true })
          : Promise.resolve({ data: [] }),
      ])

    const kuIds = (tkmRows || []).map((r: any) => r.knowledge_unit_id)
    const { data: kuRowsRaw } = kuIds.length
      ? await db
          .from('vnu_knowledge_units')
          .select('id, slug, title, is_trap_prone, verification_status')
          .in('id', kuIds)
          .order('sort_order', { ascending: true })
      : { data: [] }

    const legalArticleIds = Array.from(new Set((legalRefs || []).map((r: any) => r.legal_article_id)))
    const { data: legalArticles } = legalArticleIds.length
      ? await db
          .from('vnu_legal_articles')
          .select('id, cite_key, article_number, article_title, study_explanation')
          .in('id', legalArticleIds)
      : { data: [] }

    let masteryRows: any[] = []
    if (actor && kuIds.length > 0) {
      const { data: mast } = await db
        .from('vnu_user_mastery')
        .select('knowledge_unit_id, status, attempts_count, correct_count, mastery_score')
        .eq('user_id', actor.id)
        .in('knowledge_unit_id', kuIds)
      masteryRows = mast || []
    }
    const masteryMap: Record<string, any> = {}
    for (const m of masteryRows) masteryMap[m.knowledge_unit_id] = m

    const kuRows = kuRowsRaw || []
    const kuIdsFinal = kuRows.map((k: any) => k.id)
    const { data: kuQMap } = kuIdsFinal.length
      ? await db
          .from('vnu_question_knowledge_mappings')
          .select('question_id, knowledge_unit_id, cognitive_level')
          .in('knowledge_unit_id', kuIdsFinal)
      : { data: [] }

    const mappedQIds = Array.from(new Set((kuQMap || []).map((m: any) => m.question_id)))
    const { data: inlineQs } = mappedQIds.length
      ? await db
          .from('vnu_questions')
          .select('id, question_type, stem_md, difficulty, cognitive_level, status, deleted_at')
          .in('id', mappedQIds)
          .eq('status', 'published')
          .is('deleted_at', null)
      : { data: [] }

    const inlineQIds = (inlineQs || []).map((q: any) => q.id)
    const { data: inlineOpts } = inlineQIds.length
      ? await db
          .from('vnu_question_options')
          .select('id, question_id, option_key, content_md, sort_order')
          .in('question_id', inlineQIds)
          .order('sort_order', { ascending: true })
      : { data: [] }

    const optsByQId: Record<string, any[]> = {}
    for (const o of inlineOpts || []) {
      ;(optsByQId[o.question_id] = optsByQId[o.question_id] || []).push(o)
    }
    const qById: Record<string, any> = {}
    for (const q of inlineQs || []) qById[q.id] = q

    // Group up to 3 diverse (remember, understand, apply) inline check questions per KU
    const inlineQuestionsByKu: Record<string, any[]> = {}
    for (const ku of kuRows) {
      const candidates = (kuQMap || [])
        .filter((m: any) => m.knowledge_unit_id === ku.id && qById[m.question_id])
        .map((m: any) => ({ ...qById[m.question_id], cognitive_level: m.cognitive_level }))
      const picked: any[] = []
      const seen = new Set<string>()
      for (const lvl of ['remember', 'understand', 'apply']) {
        const found = candidates.find((c: any) => c.cognitive_level === lvl && !seen.has(c.id))
        if (found) {
          seen.add(found.id)
          picked.push(stripQuestionAnswersForStudent(found, optsByQId[found.id] || []))
        }
      }
      for (const c of candidates) {
        if (picked.length >= 3) break
        if (!seen.has(c.id)) {
          seen.add(c.id)
          picked.push(stripQuestionAnswersForStudent(c, optsByQId[c.id] || []))
        }
      }
      inlineQuestionsByKu[ku.id] = picked
    }

    const { count: comingSoonUnitsCount } = await db
      .from('vnu_units')
      .select('id', { count: 'exact', head: true })
      .eq('subject_id', subject.id)
      .eq('status', 'draft')
      .is('deleted_at', null)

    return NextResponse.json({
      success: true,
      subject,
      unit,
      article: {
        ...article,
        content_md: sanitizeTheoryHtml(article.content_md || ''),
      },
      sources,
      prevArticle,
      nextArticle,
      progress,
      highlights,
      editorialHighlights: edHighlights || [],
      knowledgeUnits: kuRows.map((ku: any) => ({
        ...ku,
        mastery: masteryMap[ku.id] || null,
      })),
      inlineQuestionsByKu,
      studentCoverageSummary: {
        comingSoonUnitsCount: comingSoonUnitsCount || 0,
      },
      learningObjectives: objRows || [],
      legalArticles: legalArticles || [],
      note,
      isBookmarked,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải bài lý thuyết' }, { status: 500 })
  }
}
