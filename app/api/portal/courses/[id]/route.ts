import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { requirePortalAccess } from '@/lib/portalAuth'
import { FEPN_CATEGORY_LABELS, getFepnCategoryKey, isPortalAudioMaterial } from '@/lib/portalUtils'

export const dynamic = 'force-dynamic'

async function safeQuery<T = any>(builder: PromiseLike<T>): Promise<any> {
  try {
    return await builder
  } catch (err: any) {
    return { data: [], error: err }
  }
}

async function buildFepnModules(db: any, fepnSubjectId: string) {
  const { data: materials } = await safeQuery(
    db
      .from('fepn_materials')
      .select('id, subject_id, category, title, description, file_url, file_type, extra_info, created_at')
      .eq('subject_id', fepnSubjectId)
      .order('created_at', { ascending: false })
  )

  const list = Array.isArray(materials) ? materials : []
  const orderKeys = ['slides', 'exercises', 'videos', 'exams', 'recordings']
  const modules: any[] = []

  orderKeys.forEach((key, idx) => {
    const items = list.filter((m: any) => getFepnCategoryKey(m) === key)
    if (items.length === 0) return
    modules.push({
      id: `fepn-cat-${key}`,
      title: FEPN_CATEGORY_LABELS[key] || key,
      description: `${items.length} học liệu tích hợp native`,
      sort_order: idx,
      items: items.map((m: any, mIdx: number) => ({
        id: `mat-${m.id}`,
        title: m.title,
        item_type: isPortalAudioMaterial(m)
          ? 'audio'
          : key === 'videos'
          ? 'video'
          : key === 'exams'
          ? 'exam'
          : key === 'exercises'
          ? 'assignment'
          : 'slide',
        category: key,
        file_type: m.file_type || key,
        extra_info: m.extra_info || '',
        link_url: m.file_url || '',
        description: m.description || '',
        created_at: m.created_at,
        is_completed: false,
        sort_order: mIdx,
      })),
    })
  })

  return modules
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
    const { data: subj } = await safeQuery(
      db.from('fepn_subjects').select('*').eq('id', rawId).maybeSingle()
    )

    if (!subj) return NextResponse.json({ error: 'Không tìm thấy môn học.' }, { status: 404 })

    const modules = await buildFepnModules(db, rawId)

    return NextResponse.json({
      dataSource: 'native_fepn_sync',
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
  const { data: course, error } = await safeQuery(
    db
      .from('portal_courses')
      .select('*')
      .eq('id', courseId)
      .is('deleted_at', null)
      .maybeSingle()
  )

  if (error || !course) {
    return NextResponse.json({ error: 'Không tìm thấy môn học.' }, { status: 404 })
  }
  if (!actor.isAdmin && course.status !== 'published') {
    return NextResponse.json({ error: 'Môn học này hiện chưa được xuất bản.' }, { status: 403 })
  }

  const [modRes, itemRes, progRes, annRes, asgRes, quizRes, enrRes] = await Promise.all([
    safeQuery(db.from('portal_modules').select('*').eq('course_id', courseId).is('deleted_at', null).order('sort_order', { ascending: true })),
    safeQuery(db.from('portal_module_items').select('*').eq('course_id', courseId).is('deleted_at', null).order('sort_order', { ascending: true })),
    safeQuery(db.from('portal_progress').select('item_id, is_completed, completed_at').eq('user_id', actor.id).eq('course_id', courseId)),
    safeQuery(db.from('portal_announcements').select('*').eq('course_id', courseId).is('deleted_at', null).order('is_pinned', { ascending: false }).order('created_at', { ascending: false })),
    safeQuery(db.from('portal_assignments').select('*').eq('course_id', courseId).is('deleted_at', null).order('due_at', { ascending: true })),
    safeQuery(db.from('portal_quiz_links').select('*, exams(id, title, time_limit, status)').eq('course_id', courseId).order('sort_order', { ascending: true })),
    safeQuery(db.from('portal_enrollments').select('user_id, role, profiles(id, full_name, avatar_url)').eq('course_id', courseId).limit(100)),
  ])

  const doneSet = new Set(
    (progRes?.data || []).filter((p: any) => p.is_completed).map((p: any) => p.item_id)
  )

  const items = (itemRes?.data || [])
    .filter((it: any) => actor.isAdmin || it.status !== 'draft')
    .map((it: any) => ({
      ...it,
      link_url: it.link_url || it.external_url || '',
      is_completed: doneSet.has(it.id),
    }))

  let modules = (modRes?.data || [])
    .filter((m: any) => actor.isAdmin || m.status !== 'draft')
    .map((m: any) => ({
      ...m,
      items: items.filter((it: any) => it.module_id === m.id),
    }))

  // If this migrated course originated from fepn_subjects and has no portal_modules yet, load native FEPN modules directly
  if (modules.length === 0 && course.source_table === 'fepn_subjects' && course.source_id) {
    modules = await buildFepnModules(db, String(course.source_id))
  }

  return NextResponse.json({
    dataSource: 'portal',
    course: {
      ...course,
      color: course.color || course.color_hex || '#166534',
      syllabus_html: course.syllabus_html || course.syllabus_md || course.description || '',
    },
    modules,
    announcements: (annRes?.data || []).map((a: any) => ({ ...a, published_at: a.published_at || a.publish_at || a.created_at })),
    assignments: (asgRes?.data || []).filter((a: any) => actor.isAdmin || a.status !== 'draft'),
    quizzes: (quizRes?.data || []).filter((q: any) => actor.isAdmin || q.status !== 'draft'),
    people: (enrRes?.data || []).map((e: any) => ({
      id: e.user_id,
      fullName: e.profiles?.full_name || 'Sinh viên ĐHQGHN',
      avatarUrl: e.profiles?.avatar_url || '',
      roleInCourse: e.role || 'student',
    })),
  })
}
