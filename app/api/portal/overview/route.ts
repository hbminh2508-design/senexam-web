import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getPortalActor, requirePortalAccess } from '@/lib/portalAuth'
import {
  COURSE_COLOR_SWATCHES,
  DEFAULT_FEPN_UTILITIES,
  sanitizePortalUrl,
  type FepnUtilityConfig,
} from '@/lib/portalUtils'

export const dynamic = 'force-dynamic'

async function safeQuery<T = any>(builder: PromiseLike<T>): Promise<any> {
  try {
    return await builder
  } catch (err: any) {
    return { data: [], error: err }
  }
}

function isMissingTableError(error: any): boolean {
  if (!error) return false
  const msg = String(error.message || error.details || '').toLowerCase()
  return error.code === '42P01' || msg.includes('does not exist') || msg.includes('relation')
}

export async function GET(request: Request) {
  const actor = await getPortalActor(request)
  if (!actor) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập SenExam để truy cập VNU Portal.' }, { status: 401 })
  }
  if (!actor.isAllowed) {
    return NextResponse.json(
      {
        error: 'VNU Portal chỉ dành cho tài khoản có email đã xác thực thuộc tên miền @vnu.edu.vn hoặc quản trị viên được phân quyền.',
        code: 'VNU_ACCESS_DENIED',
        email: actor.email,
      },
      { status: 403 }
    )
  }

  const db: any = getSupabaseAdmin()
  const { searchParams } = new URL(request.url)
  const semesterFilter = searchParams.get('semester') || ''
  const yearFilter = searchParams.get('year') || ''
  const statusFilter = searchParams.get('status') || ''

  // 1. Load feature settings & FEPN utilities
  let utilities: FepnUtilityConfig[] = DEFAULT_FEPN_UTILITIES
  let portalBranding = {
    name: 'VNU Portal',
    subtitle: 'Không gian học tập dành cho sinh viên ĐHQGHN — Vận hành trên nền tảng SenExam',
    maintenanceMode: false,
    allowSelfEnroll: true,
  }

  const settingsRes = await safeQuery(
    db.from('portal_feature_settings').select('key, value_json')
  )
  if (Array.isArray(settingsRes?.data)) {
    for (const row of settingsRes.data) {
      if (row.key === 'fepn_utilities' && Array.isArray(row.value_json)) {
        utilities = row.value_json
      } else if (row.key === 'portal_branding' && row.value_json && typeof row.value_json === 'object') {
        portalBranding = { ...portalBranding, ...row.value_json }
      }
    }
  }

  const visibleUtilities = utilities
    .filter((u) => u.enabled && (!u.requiresAdmin || actor.isAdmin))
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))

  // 2. Load semesters
  const semRes = await safeQuery(
    db
      .from('portal_semesters')
      .select('id, code, name, academic_year, is_active, term_number')
      .order('term_number', { ascending: true })
  )
  const semesters: any[] = Array.isArray(semRes?.data) ? semRes.data : []

  // 3. Load courses from portal_courses AND seamlessly merge any un-migrated vnu_subjects + fepn_subjects natively
  let portalCourses: any[] = []
  let dataSource: 'portal' | 'legacy_fallback' = 'portal'

  {
    let query = db
      .from('portal_courses')
      .select('id, code, slug, title, short_title, description, faculty, department, semester_id, academic_year, color_hex, cover_url, status, credits, source_table, source_id, allow_self_enroll, updated_at')
      .is('deleted_at', null)
      .order('sort_order', { ascending: true })
      .order('title', { ascending: true })

    if (!actor.isAdmin) {
      query = query.eq('status', 'published')
    }
    if (semesterFilter) query = query.eq('semester_id', semesterFilter)
    if (yearFilter) query = query.eq('academic_year', yearFilter)

    const { data: rows, error } = await safeQuery(query)
    if (error && isMissingTableError(error)) {
      dataSource = 'legacy_fallback'
    } else if (Array.isArray(rows)) {
      portalCourses = rows.map((c: any) => ({
        ...c,
        short_name: c.short_title || c.code || '',
        school: c.department || 'ĐHQGHN',
        color: c.color_hex || '#166534',
        thumbnail_url: c.cover_url || null,
      }))
    }
  }

  const existingSourceKeys = new Set(
    portalCourses
      .filter((c) => c.source_table && c.source_id)
      .map((c) => `${c.source_table}:${c.source_id}`)
  )

  const [vnuRes, fepnRes, fepnMatRes] = await Promise.all([
    safeQuery(
      db
        .from('vnu_subjects')
        .select('id, code, name, short_name, description, slug, status, updated_at')
        .order('sort_order', { ascending: true })
    ),
    safeQuery(
      db
        .from('fepn_subjects')
        .select('id, code, name, description, semester, credits, icon, created_at, enable_recordings')
        .order('code', { ascending: true })
    ),
    safeQuery(
      db
        .from('fepn_materials')
        .select('id, subject_id, category, file_type, extra_info')
    ),
  ])

  const vnuRows = Array.isArray(vnuRes?.data) ? vnuRes.data : []
  const fepnRows = Array.isArray(fepnRes?.data) ? fepnRes.data : []
  const fepnMats = Array.isArray(fepnMatRes?.data) ? fepnMatRes.data : []

  const fepnStatsBySubject = new Map<
    string,
    { slides: number; exercises: number; videos: number; exams: number; recordings: number; total: number }
  >()
  for (const m of fepnMats) {
    const sid = String(m.subject_id || '')
    if (!sid) continue
    if (!fepnStatsBySubject.has(sid)) {
      fepnStatsBySubject.set(sid, { slides: 0, exercises: 0, videos: 0, exams: 0, recordings: 0, total: 0 })
    }
    const bucket = fepnStatsBySubject.get(sid)!
    bucket.total += 1
    const cat = String(m.category || '').toLowerCase()
    const isAudio =
      cat === 'recordings' ||
      cat === 'recording' ||
      String(m.file_type || '').toLowerCase() === 'audio' ||
      String(m.extra_info || '').includes('[AUDIO_RECORDING]')
    if (isAudio) bucket.recordings += 1
    else if (cat === 'slides') bucket.slides += 1
    else if (cat === 'exercises') bucket.exercises += 1
    else if (cat === 'videos') bucket.videos += 1
    else if (cat === 'exams') bucket.exams += 1
  }

  const enrichedPortalCourses = portalCourses.map((c: any) => {
    if (c.source_table === 'fepn_subjects' && c.source_id) {
      return {
        ...c,
        materialStats: fepnStatsBySubject.get(String(c.source_id)) || null,
      }
    }
    return c
  })

  const unmigratedCourses = [
    ...vnuRows
      .filter((s: any) => !existingSourceKeys.has(`vnu_subjects:${s.id}`))
      .filter((s: any) => actor.isAdmin || s.status === 'published' || !s.status)
      .map((s: any, idx: number) => ({
        id: `vnu-${s.id}`,
        code: s.code || s.short_name || 'VNU',
        title: s.name,
        short_name: s.short_name || s.code || '',
        description: s.description || '',
        faculty: 'Đại học Quốc gia Hà Nội',
        school: 'ĐHQGHN',
        semester_id: null,
        academic_year: '',
        color: COURSE_COLOR_SWATCHES[idx % COURSE_COLOR_SWATCHES.length],
        thumbnail_url: null,
        status: s.status || 'published',
        credits: null,
        source_table: 'vnu_subjects',
        source_id: String(s.id),
        slug: s.slug || '',
        allow_self_enroll: true,
        updated_at: s.updated_at,
      })),
    ...fepnRows
      .filter((s: any) => !existingSourceKeys.has(`fepn_subjects:${s.id}`))
      .map((s: any, idx: number) => ({
        id: `fepn-${s.id}`,
        code: s.code || 'FEPN',
        title: s.name,
        short_name: s.code || '',
        description: s.description || '',
        faculty: 'Khoa Vật lý kỹ thuật & Công nghệ Nano',
        school: 'UET — ĐHQGHN',
        semester_id: null,
        academic_year: s.semester ? String(s.semester) : '',
        color: COURSE_COLOR_SWATCHES[(idx + 2) % COURSE_COLOR_SWATCHES.length],
        thumbnail_url: null,
        status: 'published',
        credits: s.credits || null,
        source_table: 'fepn_subjects',
        source_id: String(s.id),
        materialStats: fepnStatsBySubject.get(String(s.id)) || null,
        allow_self_enroll: true,
        updated_at: s.created_at,
      })),
  ]

  const courses = [...enrichedPortalCourses, ...unmigratedCourses]

  // 4. Load user enrollments & progress
  const enrollmentMap = new Map<string, any>()
  const progressMap = new Map<string, { completed: number; total: number }>()

  if (dataSource === 'portal' && courses.length > 0) {
    const courseIds = courses.map((c) => c.id)
    try {
      const [enrRes, modItemsRes, progRes] = await Promise.all([
        db
          .from('portal_enrollments')
          .select('course_id, is_pinned, is_hidden, custom_color, status')
          .eq('user_id', actor.id)
          .in('course_id', courseIds),
        db
          .from('portal_module_items')
          .select('id, course_id')
          .is('deleted_at', null)
          .in('course_id', courseIds),
        db
          .from('portal_progress')
          .select('course_id, item_id, is_completed')
          .eq('user_id', actor.id)
          .eq('is_completed', true)
          .in('course_id', courseIds),
      ])

      for (const e of enrRes?.data || []) enrollmentMap.set(e.course_id, e)

      const totalByCourse = new Map<string, number>()
      for (const mi of modItemsRes?.data || []) {
        totalByCourse.set(mi.course_id, (totalByCourse.get(mi.course_id) || 0) + 1)
      }
      const doneByCourse = new Map<string, number>()
      for (const p of progRes?.data || []) {
        doneByCourse.set(p.course_id, (doneByCourse.get(p.course_id) || 0) + 1)
      }
      for (const cid of courseIds) {
        progressMap.set(cid, {
          completed: doneByCourse.get(cid) || 0,
          total: totalByCourse.get(cid) || 0,
        })
      }
    } catch {
      // ignore if optional tables absent
    }
  }

  // 5. Load announcements, events, recent SenExam submissions
  let announcements: any[] = []
  let events: any[] = []
  let recentGrades: any[] = []
  let unreadAnnouncementsByCourse: Record<string, number> = {}

  try {
    const annRes = await safeQuery(
      db
        .from('portal_announcements')
        .select('id, course_id, title, body, is_pinned, publish_at, created_at')
        .is('deleted_at', null)
        .eq('status', 'published')
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(12)
    )
    announcements = Array.isArray(annRes?.data)
      ? annRes.data.map((a: any) => ({ ...a, published_at: a.publish_at || a.created_at }))
      : []
    for (const a of announcements) {
      if (a.course_id) {
        unreadAnnouncementsByCourse[a.course_id] = (unreadAnnouncementsByCourse[a.course_id] || 0) + 1
      }
    }
  } catch {
    announcements = []
  }

  try {
    const evRes = await safeQuery(
      db
        .from('portal_events')
        .select('id, course_id, title, event_type, starts_at, ends_at, location, link_url')
        .gte('starts_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
        .order('starts_at', { ascending: true })
        .limit(12)
    )
    events = Array.isArray(evRes?.data)
      ? evRes.data.map((e: any) => ({ ...e, start_at: e.starts_at, end_at: e.ends_at }))
      : []
  } catch {
    events = []
  }

  try {
    const subRes = await db
      .from('submissions')
      .select('id, exam_id, score, max_score, submitted_at, created_at, exams(id, title, exam_type)')
      .eq('user_id', actor.id)
      .order('created_at', { ascending: false })
      .limit(8)
    recentGrades = (subRes?.data || []).map((s: any) => ({
      id: s.id,
      examId: s.exam_id,
      title: s.exams?.title || 'Bài kiểm tra SenExam',
      score: typeof s.score === 'number' ? s.score : null,
      maxScore: typeof s.max_score === 'number' && s.max_score > 0 ? s.max_score : 10,
      submittedAt: s.submitted_at || s.created_at,
      sourceType: 'senexam_exam',
      href: s.exam_id ? `/new-exams/${s.exam_id}` : '/dashboard',
    }))
  } catch {
    recentGrades = []
  }

  const enrichedCourses = courses
    .map((c) => {
      const enr = enrollmentMap.get(c.id)
      const prog = progressMap.get(c.id) || { completed: 0, total: 0 }
      const progressPercent = prog.total > 0 ? Math.round((prog.completed / prog.total) * 100) : null
      return {
        ...c,
        color: enr?.custom_color || c.color || '#166534',
        isPinned: Boolean(enr?.is_pinned),
        isHidden: Boolean(enr?.is_hidden),
        enrollmentStatus: enr?.status || 'active',
        completedItems: prog.completed,
        totalItems: prog.total,
        progressPercent,
        unreadAnnouncements: unreadAnnouncementsByCourse[c.id] || 0,
      }
    })
    .filter((c) => {
      if (statusFilter === 'completed') return c.enrollmentStatus === 'completed' || c.progressPercent === 100
      if (statusFilter === 'active') return c.enrollmentStatus !== 'completed' && !c.isHidden
      if (statusFilter === 'hidden') return c.isHidden
      return true
    })
    .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))

  const progressSamples = enrichedCourses
    .map((c) => c.progressPercent)
    .filter((p): p is number => typeof p === 'number')
  const overallProgress =
    progressSamples.length > 0
      ? Math.round(progressSamples.reduce((sum, p) => sum + p, 0) / progressSamples.length)
      : null

  return NextResponse.json({
    actor: {
      id: actor.id,
      email: actor.email,
      fullName: actor.fullName,
      avatarUrl: actor.avatarUrl,
      portalRole: actor.portalRole,
      isAdmin: actor.isAdmin,
    },
    branding: portalBranding,
    dataSource,
    semesters,
    courses: enrichedCourses,
    stats: {
      courseCount: enrichedCourses.filter((c) => !c.isHidden).length,
      overallProgress,
      upcomingEventsCount: events.length,
      recentGradesCount: recentGrades.length,
    },
    utilities: visibleUtilities,
    announcements,
    events,
    recentGrades,
  })
}

export async function POST(request: Request) {
  const actor = await requirePortalAccess(request)
  if (!actor) {
    return NextResponse.json({ error: 'Không có quyền truy cập VNU Portal.' }, { status: 403 })
  }

  let body: any = {}
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, { status: 400 })
  }

  const courseId = String(body.courseId || '').trim()
  if (!courseId || courseId.startsWith('vnu-') || courseId.startsWith('fepn-')) {
    return NextResponse.json(
      { error: 'Chức năng tùy chỉnh môn học sẽ hoạt động đầy đủ sau khi áp dụng migration VNU Portal.' },
      { status: 409 }
    )
  }

  const db: any = getSupabaseAdmin()
  const patch: Record<string, any> = {
    user_id: actor.id,
    course_id: courseId,
    updated_at: new Date().toISOString(),
  }

  if (typeof body.isPinned === 'boolean') patch.is_pinned = body.isPinned
  if (typeof body.isHidden === 'boolean') patch.is_hidden = body.isHidden
  if (typeof body.customColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(body.customColor)) {
    patch.custom_color = body.customColor
  }
  if (body.status && ['active', 'completed'].includes(body.status)) {
    patch.status = body.status
  }
  if (body.linkUrl) {
    patch.link_url = sanitizePortalUrl(body.linkUrl)
  }

  const { data, error } = await db
    .from('portal_enrollments')
    .upsert(patch, { onConflict: 'user_id,course_id' })
    .select()
    .maybeSingle()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ enrollment: data })
}
