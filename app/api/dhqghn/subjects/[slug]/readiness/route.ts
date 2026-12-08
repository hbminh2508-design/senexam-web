import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getDhqghnActor } from '@/lib/dhqghnAuth'
import { computeCoverageAlerts, computeKnowledgeMasteryStatus } from '@/lib/dhqghnUtils'

export const dynamic = 'force-dynamic'

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params
    const db: any = getSupabaseAdmin()
    const actor = await getDhqghnActor(request)

    const { data: subject } = await db
      .from('vnu_subjects')
      .select('id, slug, name, short_name, code, unit_label, status')
      .eq('slug', slug)
      .is('deleted_at', null)
      .maybeSingle()

    if (!subject) {
      return NextResponse.json({ error: 'Không tìm thấy học phần' }, { status: 404 })
    }

    const [
      { data: units },
      { data: articles },
      { data: knowledgeUnits },
      { data: theoryMappings },
      { data: questionMappings },
      { data: sourceMappings },
      { data: legalRefs },
    ] = await Promise.all([
      db.from('vnu_units').select('*').eq('subject_id', subject.id).is('deleted_at', null).order('sort_order', { ascending: true }),
      db.from('vnu_theory_articles').select('id, unit_id, slug, title, status').eq('subject_id', subject.id).is('deleted_at', null).eq('status', 'published'),
      db.from('vnu_knowledge_units').select('*').eq('subject_id', subject.id).is('deleted_at', null).eq('status', 'published').order('sort_order', { ascending: true }),
      db.from('vnu_theory_knowledge_mappings').select('theory_article_id, knowledge_unit_id'),
      db.from('vnu_question_knowledge_mappings').select('question_id, knowledge_unit_id, cognitive_level'),
      db.from('vnu_knowledge_source_mappings').select('knowledge_unit_id, source_id'),
      db.from('vnu_legal_references').select('legal_article_id, theory_article_id, knowledge_unit_id'),
    ])

    const kuList = knowledgeUnits || []
    const kuIds = new Set(kuList.map((k: any) => k.id))
    const filteredTheoryMappings = (theoryMappings || []).filter((m: any) => kuIds.has(m.knowledge_unit_id))
    const filteredQMappings = (questionMappings || []).filter((m: any) => kuIds.has(m.knowledge_unit_id))
    const filteredSrcMappings = (sourceMappings || []).filter((m: any) => kuIds.has(m.knowledge_unit_id))
    const filteredLegalRefs = (legalRefs || []).filter((m: any) => kuIds.has(m.knowledge_unit_id) || (articles || []).some((a: any) => a.id === m.theory_article_id))

    const alerts = computeCoverageAlerts(
      kuList,
      filteredTheoryMappings,
      filteredQMappings,
      filteredLegalRefs,
      filteredSrcMappings
    )
    const verifiedCount = kuList.filter(
      (k: any) => k.verification_status === 'verified' || k.verification_status === 'official_syllabus'
    ).length
    const coverageRatio = kuList.length > 0 ? Math.round((verifiedCount / kuList.length) * 100) : 0

    let progressRows: any[] = []
    let masteryRows: any[] = []
    let dueQueueCount = 0

    if (actor) {
      const [{ data: prog }, { data: mast }, { count: dueCnt }] = await Promise.all([
        db.from('vnu_user_progress').select('article_id, is_completed').eq('user_id', actor.id).eq('subject_id', subject.id),
        db.from('vnu_user_mastery').select('*').eq('user_id', actor.id).eq('subject_id', subject.id),
        db
          .from('vnu_review_queue')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', actor.id)
          .eq('subject_id', subject.id)
          .lte('next_review_at', new Date().toISOString()),
      ])
      progressRows = prog || []
      masteryRows = mast || []
      dueQueueCount = dueCnt || 0
    }

    const completedArticleSet = new Set(progressRows.filter((p) => p.is_completed).map((p) => p.article_id))
    const theoryByKu = new Map<string, string>()
    for (const tm of filteredTheoryMappings) theoryByKu.set(tm.knowledge_unit_id, tm.theory_article_id)
    const masteryByKu: Record<string, any> = {}
    for (const m of masteryRows) masteryByKu[m.knowledge_unit_id] = m

    const unitKnowledgeBreakdown = kuList.map((ku: any) => {
      const artId = theoryByKu.get(ku.id)
      const hasRead = Boolean(artId && completedArticleSet.has(artId))
      const m = masteryByKu[ku.id]
      const computedStatus = m
        ? m.status
        : computeKnowledgeMasteryStatus({ hasRead, attemptsCount: 0, correctCount: 0, streak: 0 })
      return {
        id: ku.id,
        unitId: ku.unit_id,
        title: ku.title,
        isTrapProne: ku.is_trap_prone,
        status: computedStatus,
        attemptsCount: m?.attempts_count || 0,
        correctCount: m?.correct_count || 0,
        masteryScore: m?.mastery_score || 0,
      }
    })

    const testedCount = unitKnowledgeBreakdown.filter((u: any) => u.attemptsCount > 0).length
    const masteredCount = unitKnowledgeBreakdown.filter((u: any) => u.status === 'mastered').length
    const readingPercent =
      (articles || []).length > 0 ? Math.round((completedArticleSet.size / articles.length) * 100) : 0
    const testedPercent = kuList.length > 0 ? Math.round((testedCount / kuList.length) * 100) : 0
    const masteryPercent = testedCount > 0 ? Math.round((masteredCount / kuList.length) * 100) : null

    const lessonBreakdown = (units || []).map((u: any) => {
      const unitArt = (articles || []).find((a: any) => a.unit_id === u.id)
      const unitKus = unitKnowledgeBreakdown.filter((k: any) => k.unitId === u.id)
      const unitTested = unitKus.filter((k: any) => k.attemptsCount > 0).length
      const unitMastered = unitKus.filter((k: any) => k.status === 'mastered').length
      return {
        id: u.id,
        slug: u.slug,
        title: u.title,
        status: u.status,
        articleHref: unitArt ? `/dhqghn-dashboard/theory/${subject.slug}/${unitArt.slug}` : null,
        hasRead: Boolean(unitArt && completedArticleSet.has(unitArt.id)),
        totalKus: unitKus.length,
        testedKus: unitTested,
        masteredKus: unitMastered,
      }
    })

    let recentAttempts: any[] = []
    if (actor) {
      const { data: recRows } = await db
        .from('vnu_user_attempts')
        .select('id, question_id, is_correct, created_at')
        .eq('user_id', actor.id)
        .eq('subject_id', subject.id)
        .order('created_at', { ascending: false })
        .limit(8)
      recentAttempts = recRows || []
    }

    // Legal articles tied to this subject
    const legalArticleIds = Array.from(new Set(filteredLegalRefs.map((r: any) => r.legal_article_id).filter(Boolean)))
    const { data: legalToReview } = legalArticleIds.length
      ? await db
          .from('vnu_legal_articles')
          .select('id, cite_key, article_number, article_title')
          .in('id', legalArticleIds)
          .limit(12)
      : { data: [] }

    return NextResponse.json({
      success: true,
      subject,
      metrics: {
        readingPercent,
        completedLessons: completedArticleSet.size,
        totalLessons: (articles || []).length,
        testedCount,
        testedPercent,
        totalKnowledgeUnits: kuList.length,
        masteredCount,
        masteryPercent,
        coveragePercent: coverageRatio,
        documentCoveragePercent: coverageRatio,
        dueQueueCount,
        coverageGapCount: alerts.length,
      },
      units: units || [],
      lessonBreakdown,
      recentAttempts,
      weakUnits: unitKnowledgeBreakdown.filter((u: any) => u.status === 'needs_review'),
      untestedUnits: unitKnowledgeBreakdown.filter((u: any) => u.status === 'untested' || u.status === 'not_started'),
      trapUnits: unitKnowledgeBreakdown.filter((u: any) => u.isTrapProne),
      legalToReview: legalToReview || [],
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi đánh giá sẵn sàng kỳ thi' }, { status: 500 })
  }
}
