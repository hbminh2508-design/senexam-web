import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getDhqghnActor } from '@/lib/dhqghnAuth'
import { stripQuestionAnswersForStudent, selectCoveragePracticeQuestions } from '@/lib/dhqghnUtils'

export const dynamic = 'force-dynamic'

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params
    const body = await request.json().catch(() => ({}))
    const {
      mode = 'random',
      unitId = '',
      setId = '',
      tag = '',
      difficulty = '',
      knowledgeUnitId = '',
      questionId = '',
      limit = 20,
      shuffleOptions = false,
    } = body || {}

    const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100)
    const db: any = getSupabaseAdmin()
    const actor = await getDhqghnActor(request)

    const { data: subject } = await db
      .from('vnu_subjects')
      .select('id, slug, name, short_name')
      .eq('slug', slug)
      .is('deleted_at', null)
      .in('status', ['published', 'coming_soon'])
      .maybeSingle()

    if (!subject) {
      return NextResponse.json({ error: 'Không tìm thấy học phần' }, { status: 404 })
    }

    let filterQuestionIds: string[] | null = null

    if (questionId) {
      filterQuestionIds = [questionId]
    } else if (knowledgeUnitId) {
      const { data: qm } = await db
        .from('vnu_question_knowledge_mappings')
        .select('question_id')
        .eq('knowledge_unit_id', knowledgeUnitId)
      filterQuestionIds = (qm || []).map((r: any) => r.question_id)
      if (filterQuestionIds && filterQuestionIds.length === 0) {
        return NextResponse.json({ success: true, questions: [], bookmarkedIds: [] })
      }
    } else if (mode === 'wrong' || mode === 'bookmarked' || mode === 'srs' || mode === 'untested' || mode === 'weak') {
      if (!actor) {
        return NextResponse.json(
          { error: 'Vui lòng đăng nhập để sử dụng chế độ ôn tập cá nhân hóa.' },
          { status: 401 }
        )
      }
      if (mode === 'wrong' || mode === 'weak') {
        const { data: wrongRows } = await db
          .from('vnu_user_attempts')
          .select('question_id')
          .eq('user_id', actor.id)
          .eq('subject_id', subject.id)
          .eq('is_correct', false)
        filterQuestionIds = Array.from(new Set((wrongRows || []).map((r: any) => r.question_id)))
      } else if (mode === 'bookmarked') {
        const { data: bmRows } = await db
          .from('vnu_user_bookmarks')
          .select('item_id')
          .eq('user_id', actor.id)
          .eq('subject_id', subject.id)
          .eq('item_type', 'question')
        filterQuestionIds = (bmRows || []).map((r: any) => r.item_id)
      } else if (mode === 'srs') {
        const { data: dueRows } = await db
          .from('vnu_review_queue')
          .select('question_id')
          .eq('user_id', actor.id)
          .eq('subject_id', subject.id)
          .lte('next_review_at', new Date().toISOString())
        filterQuestionIds = (dueRows || []).map((r: any) => r.question_id)
      } else if (mode === 'untested') {
        const [{ data: allQs }, { data: attempted }] = await Promise.all([
          db.from('vnu_questions').select('id').eq('subject_id', subject.id).eq('status', 'published').is('deleted_at', null),
          db.from('vnu_user_attempts').select('question_id').eq('user_id', actor.id).eq('subject_id', subject.id),
        ])
        const doneSet = new Set((attempted || []).map((a: any) => a.question_id))
        filterQuestionIds = (allQs || []).map((q: any) => q.id).filter((id: string) => !doneSet.has(id))
      }
      if (filterQuestionIds && filterQuestionIds.length === 0) {
        return NextResponse.json({ success: true, questions: [], bookmarkedIds: [] })
      }
    } else if (mode === 'trap') {
      const { data: trapKus } = await db
        .from('vnu_knowledge_units')
        .select('id')
        .eq('subject_id', subject.id)
        .eq('is_trap_prone', true)
      const kuIds = (trapKus || []).map((k: any) => k.id)
      if (kuIds.length > 0) {
        const { data: qm } = await db
          .from('vnu_question_knowledge_mappings')
          .select('question_id')
          .in('knowledge_unit_id', kuIds)
        filterQuestionIds = Array.from(new Set((qm || []).map((r: any) => r.question_id)))
      }
    } else if (mode === 'legal') {
      const { data: legalRefs } = await db
        .from('vnu_legal_references')
        .select('question_id')
        .not('question_id', 'is', null)
      filterQuestionIds = Array.from(new Set((legalRefs || []).map((r: any) => r.question_id).filter(Boolean)))
    } else if (setId) {
      const { data: setItems } = await db
        .from('vnu_exercise_set_items')
        .select('question_id')
        .eq('set_id', setId)
        .order('sort_order', { ascending: true })
      filterQuestionIds = (setItems || []).map((i: any) => i.question_id)
      if (filterQuestionIds && filterQuestionIds.length === 0) {
        return NextResponse.json({ success: true, questions: [], bookmarkedIds: [] })
      }
    }

    let query = db
      .from('vnu_questions')
      .select('id, subject_id, unit_id, theory_article_id, question_type, stem_md, image_url, difficulty, cognitive_level, tags, created_at')
      .eq('subject_id', subject.id)
      .is('deleted_at', null)
      .eq('status', 'published')

    if (unitId) query = query.eq('unit_id', unitId)
    if (difficulty) query = query.eq('difficulty', difficulty)
    if (tag) query = query.contains('tags', [tag])
    if (filterQuestionIds) query = query.in('id', filterQuestionIds)

    const { data: rows, error } = await query
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    let selected = rows || []

    // Fetch KU mappings for all candidate questions so session & coverage summary work seamlessly
    const allCandIds = selected.map((q: any) => q.id)
    const { data: allMappings } = allCandIds.length
      ? await db
          .from('vnu_question_knowledge_mappings')
          .select('question_id, knowledge_unit_id, cognitive_level')
          .in('question_id', allCandIds)
      : { data: [] }

    const { data: subjectKus } = await db
      .from('vnu_knowledge_units')
      .select('*')
      .eq('subject_id', subject.id)
      .eq('status', 'published')
      .is('deleted_at', null)

    const kuTitleMap: Record<string, string> = {}
    for (const k of subjectKus || []) kuTitleMap[k.id] = k.title
    const kuByQuestionMap: Record<string, { id: string; title: string }> = {}
    for (const m of allMappings || []) {
      if (!kuByQuestionMap[m.question_id]) {
        kuByQuestionMap[m.question_id] = { id: m.knowledge_unit_id, title: kuTitleMap[m.knowledge_unit_id] || '' }
      }
    }

    if (mode === 'coverage') {
      let masteryMap: Record<string, any> = {}
      const completedArticleIds = new Set<string>()
      const reviewQueueMap: Record<string, any> = {}
      const recentCorrectIds = new Set<string>()

      const { data: theoryMappings } = await db
        .from('vnu_theory_knowledge_mappings')
        .select('theory_article_id, knowledge_unit_id')

      if (actor) {
        const [{ data: mRows }, { data: pRows }, { data: rqRows }, { data: recRows }] = await Promise.all([
          db.from('vnu_user_mastery').select('*').eq('user_id', actor.id).eq('subject_id', subject.id),
          db.from('vnu_user_progress').select('article_id').eq('user_id', actor.id).eq('subject_id', subject.id).eq('is_completed', true),
          db.from('vnu_review_queue').select('*').eq('user_id', actor.id).eq('subject_id', subject.id),
          db
            .from('vnu_user_attempts')
            .select('question_id, is_correct')
            .eq('user_id', actor.id)
            .eq('subject_id', subject.id)
            .eq('is_correct', true)
            .order('created_at', { ascending: false })
            .limit(40),
        ])
        for (const m of mRows || []) masteryMap[m.knowledge_unit_id] = m
        for (const p of pRows || []) completedArticleIds.add(p.article_id)
        for (const rq of rqRows || []) if (rq.knowledge_unit_id) reviewQueueMap[rq.knowledge_unit_id] = rq
        for (const rc of recRows || []) recentCorrectIds.add(rc.question_id)
      }

      selected = selectCoveragePracticeQuestions({
        questions: selected,
        knowledgeUnits: subjectKus || [],
        questionMappings: allMappings || [],
        masteryMap,
        completedArticleIds,
        theoryMappings: theoryMappings || [],
        reviewQueueMap,
        recentCorrectIds,
        limit: safeLimit,
      })
    } else if (mode === 'random') {
      selected = [...selected].sort(() => Math.random() - 0.5).slice(0, safeLimit)
    } else {
      selected = selected.slice(0, safeLimit)
    }

    const qIds = selected.map((q: any) => q.id)
    const optionsByQuestion: Record<string, any[]> = {}

    if (qIds.length > 0) {
      const { data: optRows } = await db
        .from('vnu_question_options')
        .select('id, question_id, option_key, content_md, sort_order')
        .in('question_id', qIds)
        .order('sort_order', { ascending: true })

      for (const opt of optRows || []) {
        if (!optionsByQuestion[opt.question_id]) optionsByQuestion[opt.question_id] = []
        optionsByQuestion[opt.question_id].push(opt)
      }
    }

    let bookmarkedIds: string[] = []
    if (actor && qIds.length > 0) {
      const { data: bm } = await db
        .from('vnu_user_bookmarks')
        .select('item_id')
        .eq('user_id', actor.id)
        .eq('item_type', 'question')
        .in('item_id', qIds)
      bookmarkedIds = (bm || []).map((r: any) => r.item_id)
    }

    const sanitizedQuestions = selected.map((q: any) => {
      const opts = optionsByQuestion[q.id] || []
      const finalOpts = shuffleOptions ? [...opts].sort(() => Math.random() - 0.5) : opts
      const base = stripQuestionAnswersForStudent(q, finalOpts)
      return {
        ...base,
        cognitive_level: q.cognitive_level || 'understand',
        knowledgeUnitId: kuByQuestionMap[q.id]?.id || null,
        knowledgeUnitTitle: kuByQuestionMap[q.id]?.title || '',
      }
    })

    return NextResponse.json({
      success: true,
      questions: sanitizedQuestions,
      bookmarkedIds,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tạo phiên luyện tập' }, { status: 500 })
  }
}
