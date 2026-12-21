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

  try {
    const { data: settingsRows } = await db
      .from('portal_feature_settings')
      .select('setting_key, setting_value')
    if (Array.isArray(settingsRows)) {
      for (const row of settingsRows) {
        if (row.setting_key === 'fepn_utilities' && Array.isArray(row.setting_value)) {
          utilities = row.setting_value
        } else if (row.setting_key === 'portal_branding' && row.setting_value && typeof row.setting_value === 'object') {
          portalBranding = { ...portalBranding, ...row.setting_value }
        }
      }
    }
  } catch {
    // Use defaults before migration 028
  }

  const visibleUtilities = utilities
    .filter((u) => u.enabled && (!u.requiresAdmin || actor.isAdmin))
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))

  // 2. Load semesters
  let semesters: any[] = []
  try {
    const { data } = await db
      .from('portal_semesters')
      .select('id, code, name, academic_year, is_current, sort_order')
      .is('deleted_at', null)
      .order('sort_order', { ascending: true })
    if (Array.isArray(data)) semesters = data
  } catch {
    semesters = []
  }

  // 3. Load courses from portal_courses (with fallback to real vnu_subjects + fepn_subjects)
  let courses: any[] = []
  let dataSource: 'portal' | 'legacy_fallback' = 'portal'

  try {
    let query = db
      .from('portal_courses')
      .select('id, code, title, short_name, description, faculty, school, semester_id, academic_year, color, thumbnail_url, status, credits, source_table, source_id, allow_self_enroll, updated_at')
      .is('deleted_at', null)
      .order('sort_order', { ascending: true })
      .order('title', { ascending: true })

    if (!actor.isAdmin) {
      query = query.eq('status', 'published')
    }
    if (semesterFilter) query = query.eq('semester_id', semesterFilter)
    if (yearFilter) query = query.eq('academic_year', yearFilter)

    const { data: portalCourses, error } = await query
    if (error && isMissingTableError(error)) {
      dataSource = 'legacy_fallback'
    } else if (Array.isArray(portalCourses) && portalCourses.length > 0) {
      courses = portalCourses
    } else {
      dataSource = 'legacy_fallback'
    }
  } catch {
    dataSource = 'legacy_fallback'
  }

  if (dataSource === 'legacy_fallback') {
    const [vnuRes, fepnRes] = await Promise.all([
      safeQuery(
        db
          .from('vnu_subjects')
          .select('id, code, name, short_name, description, slug, status, updated_at')
          .order('sort_order', { ascending: true })
      ),
      safeQuery(
        db
          .from('fepn_subjects')
          .select('id, code, name, description, semester, credits, updated_at')
          .order('name', { ascending: true })
      ),
    ])

    const vnuRows = Array.isArray(vnuRes?.data) ? vnuRes.data : []
    const fepnRows = Array.isArray(fepnRes?.data) ? fepnRes.data : []

    courses = [
      ...vnuRows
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
      ...fepnRows.map((s: any, idx: number) => ({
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
        allow_self_enroll: true,
        updated_at: s.updated_at,
      })),
    ]
  }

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
    const annRes = await db
      .from('portal_announcements')
      .select('id, course_id, title, body, is_pinned, published_at, created_at')
      .is('deleted_at', null)
      .eq('is_archived', false)
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(12)
    announcements = Array.isArray(annRes?.data) ? annRes.data : []
    for (const a of announcements) {
      if (a.course_id) {
        unreadAnnouncementsByCourse[a.course_id] = (unreadAnnouncementsByCourse[a.course_id] || 0) + 1
      }
    }
  } catch {
    announcements = []
  }

  try {
    const evRes = await db
      .from('portal_events')
      .select('id, course_id, title, event_type, start_at, end_at, location, link_url')
      .is('deleted_at', null)
      .gte('start_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      .order('start_at', { ascending: true })
      .limit(12)
    events = Array.isArray(evRes?.data) ? evRes.data : []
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
