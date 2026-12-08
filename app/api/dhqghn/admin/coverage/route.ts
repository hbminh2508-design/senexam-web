import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { logDhqghnAudit, requireDhqghnRole } from '@/lib/dhqghnAuth'
import { computeCoverageAlerts, slugifyVi } from '@/lib/dhqghnUtils'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })

    const { searchParams } = new URL(request.url)
    const subjectIdParam = searchParams.get('subjectId') || ''
    const db: any = getSupabaseAdmin()

    const { data: subjects } = await db
      .from('vnu_subjects')
      .select('id, slug, name, short_name')
      .is('deleted_at', null)
      .order('sort_order', { ascending: true })

    const activeSubjectId = subjectIdParam || subjects?.[0]?.id || ''
    if (!activeSubjectId) {
      return NextResponse.json({ success: true, subjects: [], rows: [], alerts: [] })
    }

    const [
      { data: units },
      { data: knowledgeUnits },
      { data: theoryMappings },
      { data: questionMappings },
      { data: legalRefs },
      { data: sourceMappings },
      { data: objectives },
      { data: questionRows },
    ] = await Promise.all([
      db.from('vnu_units').select('id, title, sort_order').eq('subject_id', activeSubjectId).is('deleted_at', null).order('sort_order', { ascending: true }),
      db.from('vnu_knowledge_units').select('*').eq('subject_id', activeSubjectId).is('deleted_at', null).order('sort_order', { ascending: true }),
      db.from('vnu_theory_knowledge_mappings').select('theory_article_id, knowledge_unit_id'),
      db.from('vnu_question_knowledge_mappings').select('question_id, knowledge_unit_id, cognitive_level'),
      db.from('vnu_legal_references').select('legal_article_id, knowledge_unit_id'),
      db.from('vnu_knowledge_source_mappings').select('knowledge_unit_id, source_id, page_or_section'),
      db.from('vnu_learning_objectives').select('*').eq('subject_id', activeSubjectId).order('sort_order', { ascending: true }),
      db
        .from('vnu_questions')
        .select('id, stem_md, cognitive_level, difficulty, status')
        .eq('subject_id', activeSubjectId)
        .is('deleted_at', null),
    ])

    const unitMap: Record<string, any> = {}
    for (const u of units || []) unitMap[u.id] = u
    const questionById: Record<string, any> = {}
    for (const qr of questionRows || []) questionById[qr.id] = qr

    const kuList = knowledgeUnits || []
    const alerts = computeCoverageAlerts(
      kuList,
      theoryMappings || [],
      questionMappings || [],
      legalRefs || [],
      sourceMappings || []
    )

    const rows = kuList.map((ku: any) => {
      const qs = (questionMappings || []).filter((q: any) => q.knowledge_unit_id === ku.id)
      const linkedQuestions = qs
        .map((q: any) => {
          const qr = questionById[q.question_id]
          return qr
            ? {
                id: qr.id,
                stem_md: qr.stem_md,
                cognitive_level: q.cognitive_level || qr.cognitive_level,
                difficulty: qr.difficulty,
                status: qr.status,
              }
            : null
        })
        .filter(Boolean)
      const hasTheory = (theoryMappings || []).some((t: any) => t.knowledge_unit_id === ku.id)
      const legalCount = (legalRefs || []).filter((l: any) => l.knowledge_unit_id === ku.id).length
      const srcRows = (sourceMappings || []).filter((s: any) => s.knowledge_unit_id === ku.id)
      return {
        ...ku,
        unitTitle: unitMap[ku.unit_id]?.title || 'Chưa gắn bài',
        hasTheory,
        rememberCount: qs.filter((q: any) => q.cognitive_level === 'remember').length,
        understandCount: qs.filter((q: any) => q.cognitive_level === 'understand').length,
        applyCount: qs.filter((q: any) => q.cognitive_level === 'apply').length,
        legalCount,
        sourceCount: srcRows.length,
        sourceNote: srcRows[0]?.page_or_section || '',
        linkedQuestions,
      }
    })

    return NextResponse.json({
      success: true,
      subjects: subjects || [],
      activeSubjectId,
      units: units || [],
      rows,
      alerts,
      objectives: objectives || [],
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải ma trận bao phủ' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền sửa ma trận' }, { status: 403 })

    const body = await request.json().catch(() => null)
    const db: any = getSupabaseAdmin()

    if (body?.kind === 'objective') {
      const { subjectId, unitId = null, knowledgeUnitId = null, title } = body
      if (!subjectId || !title) return NextResponse.json({ error: 'Thiếu tiêu đề mục tiêu' }, { status: 400 })
      const { data, error } = await db
        .from('vnu_learning_objectives')
        .insert({
          subject_id: subjectId,
          unit_id: unitId || null,
          knowledge_unit_id: knowledgeUnitId || null,
          title: String(title).trim(),
        })
        .select()
        .single()
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ success: true, objective: data })
    }

    const { subjectId, unitId = null, title, summary = '', topicCode = '', isTrapProne = false, verificationStatus = 'verified' } = body || {}
    if (!subjectId || !title) return NextResponse.json({ error: 'Thiếu học phần hoặc tên đơn vị kiến thức' }, { status: 400 })

    const slug = `${slugifyVi(title)}-${Date.now().toString(36)}`
    const { data, error } = await db
      .from('vnu_knowledge_units')
      .insert({
        subject_id: subjectId,
        unit_id: unitId || null,
        topic_code: topicCode,
        slug,
        title: String(title).trim(),
        summary: String(summary || '').trim(),
        is_trap_prone: Boolean(isTrapProne),
        verification_status: verificationStatus,
        status: 'published',
      })
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'create', 'knowledge_unit', data.id, { title })
    return NextResponse.json({ success: true, knowledgeUnit: data })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tạo đơn vị kiến thức' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền cập nhật ma trận' }, { status: 403 })

    const body = await request.json().catch(() => null)
    const { id, verificationStatus, status, isTrapProne } = body || {}
    if (!id) return NextResponse.json({ error: 'Thiếu id' }, { status: 400 })

    const payload: Record<string, any> = { updated_at: new Date().toISOString() }
    if (verificationStatus !== undefined) payload.verification_status = verificationStatus
    if (status !== undefined) payload.status = status
    if (isTrapProne !== undefined) payload.is_trap_prone = Boolean(isTrapProne)

    const db: any = getSupabaseAdmin()
    const { error } = await db.from('vnu_knowledge_units').update(payload).eq('id', id)
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'update', 'knowledge_unit', id, payload)
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi cập nhật' }, { status: 500 })
  }
}
