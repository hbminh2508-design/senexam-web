import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { requirePortalAccess } from '@/lib/portalAuth'

export const dynamic = 'force-dynamic'

async function safeQuery<T = any>(builder: PromiseLike<T>): Promise<any> {
  try {
    return await builder
  } catch (err: any) {
    return { data: [], error: err }
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await requirePortalAccess(request)
  if (!actor) {
    return NextResponse.json({ error: 'Không có quyền truy cập VNU Portal.' }, { status: 403 })
  }

  const { id } = await context.params
  const courseId = String(id || '').trim()
  if (!courseId) {
    return NextResponse.json({ error: 'Thiếu mã môn học.' }, { status: 400 })
  }

  const db: any = getSupabaseAdmin()

  // Legacy fallback IDs (`vnu-*` or `fepn-*`) before migration 028 is executed
  if (courseId.startsWith('vnu-')) {
    const rawId = courseId.slice(4)
    const { data: subj } = await db
      .from('vnu_subjects')
      .select('*')
      .eq('id', rawId)
      .maybeSingle()

    if (!subj) return NextResponse.json({ error: 'Không tìm thấy môn học.' }, { status: 404 })

    const [unitsRes, articlesRes, testsRes] = await Promise.all([
      safeQuery(db.from('vnu_units').select('id, title, unit_type, sort_order, description').eq('subject_id', rawId).order('sort_order', { ascending: true })),
      safeQuery(db.from('vnu_theory_articles').select('id, unit_id, title, slug, status, reading_minutes').eq('subject_id', rawId).order('sort_order', { ascending: true })),
      safeQuery(db.from('vnu_tests').select('id, title, test_type, question_count, duration_minutes, exam_id, external_url, status').eq('subject_id', rawId).order('sort_order', { ascending: true })),
    ])

    const units = Array.isArray(unitsRes?.data) ? unitsRes.data : []
    const articles = (articlesRes?.data || []).filter((a: any) => actor.isAdmin || a.status === 'published')
    const tests = (testsRes?.data || []).filter((t: any) => actor.isAdmin || t.status === 'published')

    const modules = units.map((u: any) => ({
      id: u.id,
      title: u.title,
      description: u.description || '',
      sort_order: u.sort_order || 0,
      items: articles
        .filter((a: any) => a.unit_id === u.id)
        .map((a: any, idx: number) => ({
          id: `art-${a.id}`,
          title: a.title,
          item_type: 'theory',
          link_url: subj.slug ? `/dhqghn-dashboard/theory/${subj.slug}/${a.slug || a.id}` : '/dhqghn-dashboard',
          is_completed: false,
          sort_order: idx,
          meta: { readingMinutes: a.reading_minutes || null },
        })),
    }))

    if (tests.length > 0) {
      modules.push({
        id: 'vnu-tests',
        title: 'Đề kiểm tra & Luyện tập',
        description: 'Các đề thi và bài luyện tập liên kết trực tiếp với SenExam.',
        sort_order: 999,
        items: tests.map((t: any, idx: number) => ({
          id: `test-${t.id}`,
          title: t.title,
          item_type: 'quiz',
          link_url: t.exam_id ? `/new-exams/${t.exam_id}` : t.external_url || (subj.slug ? `/dhqghn-dashboard/test/${subj.slug}` : '/dhqghn-dashboard'),
          is_completed: false,
          sort_order: idx,
          meta: { durationMinutes: t.duration_minutes, questionCount: t.question_count },
        })),
      })
    }

    return NextResponse.json({
      dataSource: 'legacy_fallback',
      course: {
        id: courseId,
        code: subj.code || subj.short_name || 'VNU',
        title: subj.name,
        description: subj.description || '',
        faculty: 'Đại học Quốc gia Hà Nội',
        school: 'ĐHQGHN',
        color: '#166534',
        academic_year: '',
        syllabus_html: subj.description || '',
        source_table: 'vnu_subjects',
        source_id: String(subj.id),
      },
      modules,
      announcements: [],
      assignments: [],
      quizzes: tests.map((t: any) => ({
        id: t.id,
        title: t.title,
        quiz_type: t.test_type || 'practice',
        exam_id: t.exam_id,
        external_url: t.external_url || (subj.slug ? `/dhqghn-dashboard/test/${subj.slug}` : null),
        duration_minutes: t.duration_minutes,
        question_count: t.question_count,
      })),
      people: [],
    })
  }

  if (courseId.startsWith('fepn-')) {
    const rawId = courseId.slice(5)
    const { data: subj } = await db
      .from('fepn_subjects')
      .select('*')
      .eq('id', rawId)
      .maybeSingle()

    if (!subj) return NextResponse.json({ error: 'Không tìm thấy môn học.' }, { status: 404 })

    const { data: materials } = await safeQuery(
      db
        .from('fepn_materials')
        .select('id, title, type, url, description, created_at')
        .eq('subject_id', rawId)
        .order('created_at', { ascending: false })
    )

    const grouped = new Map<string, any[]>()
    for (const m of materials || []) {
      const key = String(m.type || 'Tài liệu khác')
      if (!grouped.has(key)) grouped.set(key, [])
      grouped.get(key)!.push(m)
    }

    const modules = Array.from(grouped.entries()).map(([typeName, list], idx) => ({
      id: `fepn-type-${idx}`,
      title: typeName,
      description: `${list.length} tài liệu được liên kết từ kho học liệu FEPN`,
      sort_order: idx,
      items: list.map((m: any, mIdx: number) => ({
        id: `mat-${m.id}`,
        title: m.title,
        item_type: String(m.type || '').toLowerCase().includes('video')
          ? 'video'
          : String(m.type || '').toLowerCase().includes('đề')
          ? 'quiz'
          : 'pdf',
        link_url: m.url || '/fepn-dashboard',
        description: m.description || '',
        is_completed: false,
        sort_order: mIdx,
      })),
    }))

    return NextResponse.json({
      dataSource: 'legacy_fallback',
      course: {
        id: courseId,
        code: subj.code || 'FEPN',
        title: subj.name,
        description: subj.description || '',
        faculty: 'Khoa Vật lý kỹ thuật & Công nghệ Nano',
        school: 'UET — ĐHQGHN',
        color: '#0F766E',
        academic_year: subj.semester ? String(subj.semester) : '',
        credits: subj.credits || null,
        syllabus_html: subj.description || '',
        source_table: 'fepn_subjects',
        source_id: String(subj.id),
      },
      modules,
      announcements: [],
      assignments: [],
      quizzes: [],
      people: [],
    })
  }

  // Primary `portal_courses` lookup
  const { data: course, error } = await db
    .from('portal_courses')
    .select('*')
    .eq('id', courseId)
    .is('deleted_at', null)
    .maybeSingle()

  if (error || !course) {
    return NextResponse.json({ error: 'Không tìm thấy môn học.' }, { status: 404 })
  }
  if (!actor.isAdmin && course.status !== 'published') {
    return NextResponse.json({ error: 'Môn học này hiện chưa được xuất bản.' }, { status: 403 })
  }

  const [modRes, itemRes, progRes, annRes, asgRes, quizRes, enrRes] = await Promise.all([
    db.from('portal_modules').select('*').eq('course_id', courseId).is('deleted_at', null).order('sort_order', { ascending: true }),
    db.from('portal_module_items').select('*').eq('course_id', courseId).is('deleted_at', null).order('sort_order', { ascending: true }),
    db.from('portal_progress').select('item_id, is_completed, completed_at').eq('user_id', actor.id).eq('course_id', courseId),
    db.from('portal_announcements').select('*').eq('course_id', courseId).is('deleted_at', null).order('is_pinned', { ascending: false }).order('created_at', { ascending: false }),
    db.from('portal_assignments').select('*').eq('course_id', courseId).is('deleted_at', null).order('due_at', { ascending: true }),
    db.from('portal_quiz_links').select('*, exams(id, title, time_limit, status)').eq('course_id', courseId).is('deleted_at', null).order('sort_order', { ascending: true }),
    db.from('portal_enrollments').select('user_id, role_in_course, profiles(id, full_name, avatar_url)').eq('course_id', courseId).limit(100),
  ])

  const doneSet = new Set(
    (progRes?.data || []).filter((p: any) => p.is_completed).map((p: any) => p.item_id)
  )

  const items = (itemRes?.data || [])
    .filter((it: any) => actor.isAdmin || it.is_published !== false)
    .map((it: any) => ({ ...it, is_completed: doneSet.has(it.id) }))

  const modules = (modRes?.data || [])
    .filter((m: any) => actor.isAdmin || m.is_published !== false)
    .map((m: any) => ({
      ...m,
      items: items.filter((it: any) => it.module_id === m.id),
    }))

  return NextResponse.json({
    dataSource: 'portal',
    course,
    modules,
    announcements: annRes?.data || [],
    assignments: (asgRes?.data || []).filter((a: any) => actor.isAdmin || a.is_published !== false),
    quizzes: (quizRes?.data || []).filter((q: any) => actor.isAdmin || q.is_published !== false),
    people: (enrRes?.data || []).map((e: any) => ({
      id: e.user_id,
      fullName: e.profiles?.full_name || 'Sinh viên ĐHQGHN',
      avatarUrl: e.profiles?.avatar_url || '',
      roleInCourse: e.role_in_course || 'student',
    })),
  })
}
