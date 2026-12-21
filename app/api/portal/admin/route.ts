import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { logPortalAudit, requirePortalAdmin } from '@/lib/portalAuth'
import {
  COURSE_COLOR_SWATCHES,
  DEFAULT_FEPN_UTILITIES,
  sanitizePortalUrl,
} from '@/lib/portalUtils'

export const dynamic = 'force-dynamic'

async function safeQuery<T = any>(builder: PromiseLike<T>): Promise<any> {
  try {
    return await builder
  } catch (err: any) {
    return { data: [], error: err }
  }
}

function isMissingTable(error: any): boolean {
  if (!error) return false
  const msg = String(error.message || error.details || '').toLowerCase()
  return error.code === '42P01' || msg.includes('does not exist') || msg.includes('relation')
}

export async function GET(request: Request) {
  const actor = await requirePortalAdmin(request, 'editor')
  if (!actor) {
    return NextResponse.json({ error: 'Bạn không có quyền truy cập khu vực quản trị VNU Portal.' }, { status: 403 })
  }

  const db: any = getSupabaseAdmin()
  const [
    coursesRes,
    semestersRes,
    logsRes,
    settingsRes,
    examsRes,
    fepnSubRes,
    fepnMatRes,
    vnuSubRes,
    rolesRes,
    announcementsRes,
    eventsRes,
  ] = await Promise.all([
    safeQuery(db.from('portal_courses').select('*').is('deleted_at', null).order('sort_order', { ascending: true })),
    safeQuery(db.from('portal_semesters').select('*').order('term_number', { ascending: true })),
    safeQuery(db.from('portal_migration_logs').select('*').order('created_at', { ascending: false }).limit(50)),
    safeQuery(db.from('portal_feature_settings').select('*')),
    safeQuery(db.from('exams').select('id, title, time_limit, status').order('created_at', { ascending: false }).limit(100)),
    safeQuery(db.from('fepn_subjects').select('id, code, name, semester, credits').order('name', { ascending: true })),
    safeQuery(db.from('fepn_materials').select('id, subject_id, title, category, file_type').limit(2000)),
    safeQuery(db.from('vnu_subjects').select('id, code, name, short_name, slug, status').order('sort_order', { ascending: true })),
    safeQuery(db.from('portal_admin_roles').select('user_id, role, created_at, profiles(full_name)').order('created_at', { ascending: false })),
    safeQuery(db.from('portal_announcements').select('*').is('deleted_at', null).order('created_at', { ascending: false }).limit(50)),
    safeQuery(db.from('portal_events').select('*').order('starts_at', { ascending: false }).limit(50)),
  ])

  const schemaReady = !isMissingTable(coursesRes?.error)
  const settingsMap = new Map<string, any>()
  for (const s of settingsRes?.data || []) {
    const k = s.key || s.setting_key
    const v = s.value_json ?? s.setting_value
    if (k) settingsMap.set(k, v)
  }

  return NextResponse.json({
    actor: {
      id: actor.id,
      email: actor.email,
      fullName: actor.fullName,
      portalRole: actor.portalRole,
    },
    schemaReady,
    stats: {
      portalCourses: (coursesRes?.data || []).length,
      semesters: (semestersRes?.data || []).length,
      fepnSubjects: (fepnSubRes?.data || []).length,
      fepnMaterials: (fepnMatRes?.data || []).length,
      vnuSubjects: (vnuSubRes?.data || []).length,
      senExams: (examsRes?.data || []).length,
      announcements: (announcementsRes?.data || []).length,
      events: (eventsRes?.data || []).length,
    },
    courses: coursesRes?.data || [],
    semesters: semestersRes?.data || [],
    announcements: announcementsRes?.data || [],
    events: eventsRes?.data || [],
    exams: examsRes?.data || [],
    roles: rolesRes?.data || [],
    logs: logsRes?.data || [],
    utilities: Array.isArray(settingsMap.get('fepn_utilities'))
      ? settingsMap.get('fepn_utilities')
      : DEFAULT_FEPN_UTILITIES,
    branding: settingsMap.get('portal_branding') || {
      name: 'VNU Portal',
      subtitle: 'Không gian học tập dành cho sinh viên ĐHQGHN — Vận hành trên nền tảng SenExam',
      maintenanceMode: false,
      allowSelfEnroll: true,
    },
    legacyInventory: {
      fepnSubjects: fepnSubRes?.data || [],
      fepnMaterialCount: (fepnMatRes?.data || []).length,
      vnuSubjects: vnuSubRes?.data || [],
    },
  })
}

export async function POST(request: Request) {
  const actor = await requirePortalAdmin(request, 'editor')
  if (!actor) {
    return NextResponse.json({ error: 'Bạn không có quyền thực hiện thao tác quản trị.' }, { status: 403 })
  }

  let body: any = {}
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400 })
  }

  const action = String(body.action || '').trim()
  const db: any = getSupabaseAdmin()

  try {
    // ── Dry-run / Execute idempotent FEPN & VNU migration ───────────────────
    if (action === 'migration_dry_run' || action === 'migration_execute') {
      if (actor.portalRole !== 'admin' && actor.portalRole !== 'super_admin') {
        return NextResponse.json({ error: 'Chỉ Admin/Super Admin được phép chạy migration.' }, { status: 403 })
      }

      const [fepnSubRes, fepnMatRes, vnuSubRes, vnuUnitRes, vnuArtRes, vnuTestRes] = await Promise.all([
        safeQuery(db.from('fepn_subjects').select('*')),
        safeQuery(db.from('fepn_materials').select('*')),
        safeQuery(db.from('vnu_subjects').select('*')),
        safeQuery(db.from('vnu_units').select('*')),
        safeQuery(db.from('vnu_theory_articles').select('id, subject_id, unit_id, title, slug, status, reading_minutes, sort_order')),
        safeQuery(db.from('vnu_tests').select('id, subject_id, title, test_type, exam_id, external_url, status, sort_order')),
      ])

      const fepnSubjects = Array.isArray(fepnSubRes?.data) ? fepnSubRes.data : []
      const fepnMaterials = Array.isArray(fepnMatRes?.data) ? fepnMatRes.data : []
      const vnuSubjects = Array.isArray(vnuSubRes?.data) ? vnuSubRes.data : []
      const vnuUnits = Array.isArray(vnuUnitRes?.data) ? vnuUnitRes.data : []
      const vnuArticles = Array.isArray(vnuArtRes?.data) ? vnuArtRes.data : []
      const vnuTests = Array.isArray(vnuTestRes?.data) ? vnuTestRes.data : []

      if (action === 'migration_dry_run') {
        const preview = {
          fepnSubjectsCount: fepnSubjects.length,
          fepnMaterialsCount: fepnMaterials.length,
          vnuSubjectsCount: vnuSubjects.length,
          vnuUnitsCount: vnuUnits.length,
          vnuArticlesCount: vnuArticles.length,
          vnuTestsCount: vnuTests.length,
          sampleCourses: [
            ...vnuSubjects.slice(0, 5).map((s: any) => ({ source: 'vnu_subjects', id: s.id, code: s.code || s.short_name, title: s.name })),
            ...fepnSubjects.slice(0, 5).map((s: any) => ({ source: 'fepn_subjects', id: s.id, code: s.code, title: s.name })),
          ],
        }
        return NextResponse.json({ mode: 'dry_run', preview })
      }

      // Execute idempotent upsert into portal_courses, portal_modules, portal_module_items, portal_quiz_links, portal_files
      let migratedCourses = 0
      let migratedFiles = 0
      let migratedModules = 0
      let migratedItems = 0
      let migratedQuizzes = 0
      const errors: string[] = []

      for (let i = 0; i < vnuSubjects.length; i++) {
        const s = vnuSubjects[i]
        const rawSlug = String(s.slug || s.code || s.id).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '')
        const { data: course, error } = await db
          .from('portal_courses')
          .upsert(
            {
              code: s.code || s.short_name || `VNU-${i + 1}`,
              slug: `vnu-${rawSlug || i + 1}`,
              title: s.name,
              short_title: s.short_name || s.code || '',
              description: s.description || '',
              department: 'ĐHQGHN',
              faculty: 'Đại học Quốc gia Hà Nội',
              color_hex: COURSE_COLOR_SWATCHES[i % COURSE_COLOR_SWATCHES.length],
              status: s.status === 'draft' ? 'draft' : 'published',
              source_table: 'vnu_subjects',
              source_id: String(s.id),
              sort_order: s.sort_order ?? i,
            },
            { onConflict: 'source_table,source_id' }
          )
          .select('id')
          .maybeSingle()

        if (error) {
          errors.push(`vnu_subjects:${s.id} -> ${error.message}`)
          continue
        }
        migratedCourses += 1
        if (!course?.id) continue

        const units = vnuUnits.filter((u: any) => u.subject_id === s.id)
        for (const u of units) {
          const { data: mod } = await db
            .from('portal_modules')
            .upsert(
              {
                course_id: course.id,
                title: u.title,
                description: u.description || '',
                sort_order: u.sort_order || 0,
                status: 'published',
                source_table: 'vnu_units',
                source_id: String(u.id),
              },
              { onConflict: 'source_table,source_id' }
            )
            .select('id')
            .maybeSingle()

          if (mod?.id) {
            migratedModules += 1
            const arts = vnuArticles.filter((a: any) => a.unit_id === u.id)
            for (const a of arts) {
              const { error: itErr } = await db
                .from('portal_module_items')
                .upsert(
                  {
                    course_id: course.id,
                    module_id: mod.id,
                    title: a.title,
                    item_type: 'theory',
                    external_url: s.slug ? `/dhqghn-dashboard/theory/${s.slug}/${a.slug || a.id}` : '/dhqghn-dashboard',
                    linked_entity_type: 'vnu_theory_articles',
                    linked_entity_id: String(a.id),
                    status: a.status === 'published' ? 'published' : 'draft',
                    sort_order: a.sort_order || 0,
                    source_table: 'vnu_theory_articles',
                    source_id: String(a.id),
                  },
                  { onConflict: 'source_table,source_id' }
                )
              if (!itErr) migratedItems += 1
            }
          }
        }

        const tests = vnuTests.filter((t: any) => t.subject_id === s.id)
        for (const t of tests) {
          const qt = ['practice', 'quiz', 'midterm', 'final'].includes(String(t.test_type || '').toLowerCase())
            ? String(t.test_type).toLowerCase()
            : 'practice'
          const { error: qErr } = await db
            .from('portal_quiz_links')
            .upsert(
              {
                course_id: course.id,
                exam_id: t.exam_id || null,
                title: t.title,
                quiz_type: qt,
                external_url: sanitizePortalUrl(t.external_url) || (s.slug ? `/dhqghn-dashboard/test/${s.slug}` : '/dhqghn-dashboard'),
                sort_order: t.sort_order || 0,
                status: t.status === 'published' ? 'published' : 'draft',
                source_table: 'vnu_tests',
                source_id: String(t.id),
              },
              { onConflict: 'source_table,source_id' }
            )
          if (!qErr) migratedQuizzes += 1
        }
      }

      for (let i = 0; i < fepnSubjects.length; i++) {
        const s = fepnSubjects[i]
        const rawSlug = String(s.code || s.id).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '')
        const { data: course, error } = await db
          .from('portal_courses')
          .upsert(
            {
              code: s.code || `FEPN-${i + 1}`,
              slug: `fepn-${rawSlug || i + 1}`,
              title: s.name,
              short_title: s.code || '',
              description: s.description || '',
              department: 'UET — ĐHQGHN',
              faculty: 'Khoa Vật lý kỹ thuật & Công nghệ Nano',
              academic_year: s.semester ? String(s.semester) : '2025-2026',
              credits: Number(s.credits || 3),
              color_hex: COURSE_COLOR_SWATCHES[(i + 2) % COURSE_COLOR_SWATCHES.length],
              status: 'published',
              source_table: 'fepn_subjects',
              source_id: String(s.id),
              sort_order: 100 + i,
            },
            { onConflict: 'source_table,source_id' }
          )
          .select('id')
          .maybeSingle()

        if (error) {
          errors.push(`fepn_subjects:${s.id} -> ${error.message}`)
          continue
        }
        migratedCourses += 1
        if (!course?.id) continue

        const mats = fepnMaterials.filter((m: any) => m.subject_id === s.id)
        for (const m of mats) {
          const { error: fErr } = await db
            .from('portal_files')
            .upsert(
              {
                course_id: course.id,
                name: m.title,
                file_type: String(m.file_type || m.category || 'pdf'),
                external_url: sanitizePortalUrl(m.file_url) || '',
                uploader_name: 'Học liệu FEPN',
                is_hidden: false,
                source_table: 'fepn_materials',
                source_id: String(m.id),
              },
              { onConflict: 'source_table,source_id' }
            )
          if (!fErr) migratedFiles += 1
        }
      }

      await logPortalAudit(actor, 'migration_execute', 'legacy_sync', 'fepn_and_vnu', {
        migratedCourses,
        migratedModules,
        migratedItems,
        migratedQuizzes,
        migratedFiles,
        errorCount: errors.length,
      })

      return NextResponse.json({
        mode: 'execute',
        migratedCourses,
        migratedModules,
        migratedItems,
        migratedQuizzes,
        migratedFiles,
        errors,
      })
    }

    // ── Create course ───────────────────────────────────────────────────────
    if (action === 'create_course') {
      const title = String(body.title || '').trim()
      const code = String(body.code || '').trim().toUpperCase()
      if (!title || !code) {
        return NextResponse.json({ error: 'Vui lòng nhập đầy đủ mã và tên môn học.' }, { status: 400 })
      }
      const slugBase = `${code}-${title}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 64)
      const slug = `${slugBase || 'course'}-${Date.now().toString(36)}`
      const { data, error } = await db
        .from('portal_courses')
        .insert({
          code,
          slug,
          title,
          short_title: String(body.shortName || code).trim(),
          description: String(body.description || '').trim(),
          faculty: String(body.faculty || 'Đại học Quốc gia Hà Nội').trim(),
          department: String(body.school || 'ĐHQGHN').trim(),
          semester_id: body.semesterId || null,
          academic_year: String(body.academicYear || '2025-2026').trim(),
          color_hex: /^#[0-9a-fA-F]{6}$/.test(body.color || '') ? body.color : '#166534',
          status: ['draft', 'published', 'archived', 'hidden'].includes(body.status) ? body.status : 'published',
          credits: body.credits ? Number(body.credits) : 3,
          created_by: actor.id,
        })
        .select()
        .maybeSingle()

      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      await logPortalAudit(actor, 'create_course', 'portal_courses', data?.id, { code, title })
      return NextResponse.json({ course: data }, { status: 201 })
    }

    // ── Create semester ─────────────────────────────────────────────────────
    if (action === 'create_semester') {
      const code = String(body.code || '').trim()
      const name = String(body.name || '').trim()
      if (!code || !name) {
        return NextResponse.json({ error: 'Thiếu mã hoặc tên học kỳ.' }, { status: 400 })
      }
      const { data, error } = await db
        .from('portal_semesters')
        .insert({
          code,
          name,
          academic_year: String(body.academicYear || '2025-2026').trim(),
          is_active: Boolean(body.isCurrent),
        })
        .select()
        .maybeSingle()
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      await logPortalAudit(actor, 'create_semester', 'portal_semesters', data?.id, { code, name })
      return NextResponse.json({ semester: data }, { status: 201 })
    }

    // ── Create announcement ─────────────────────────────────────────────────
    if (action === 'create_announcement') {
      const title = String(body.title || '').trim()
      const content = String(body.body || '').trim()
      if (!title || !content) {
        return NextResponse.json({ error: 'Thiếu tiêu đề hoặc nội dung thông báo.' }, { status: 400 })
      }
      const { data, error } = await db
        .from('portal_announcements')
        .insert({
          course_id: body.courseId || null,
          title,
          body: content,
          is_pinned: Boolean(body.isPinned),
          author_id: actor.id,
          author_name: actor.fullName || 'Ban quản trị',
          status: 'published',
          publish_at: new Date().toISOString(),
        })
        .select()
        .maybeSingle()
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      await logPortalAudit(actor, 'create_announcement', 'portal_announcements', data?.id, { title })
      return NextResponse.json({ announcement: data }, { status: 201 })
    }

    // ── Create event ────────────────────────────────────────────────────────
    if (action === 'create_event') {
      const title = String(body.title || '').trim()
      const startAt = String(body.startAt || '').trim()
      if (!title || !startAt) {
        return NextResponse.json({ error: 'Thiếu tên sự kiện hoặc thời gian bắt đầu.' }, { status: 400 })
      }
      const normalizedType =
        body.eventType === 'quiz'
          ? 'exam'
          : ['class', 'exam', 'assignment', 'fepn', 'other'].includes(body.eventType)
          ? body.eventType
          : 'class'
      const { data, error } = await db
        .from('portal_events')
        .insert({
          course_id: body.courseId || null,
          title,
          event_type: normalizedType,
          starts_at: new Date(startAt).toISOString(),
          ends_at: body.endAt ? new Date(body.endAt).toISOString() : null,
          location: String(body.location || '').trim(),
          link_url: sanitizePortalUrl(body.linkUrl),
          created_by: actor.id,
        })
        .select()
        .maybeSingle()
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      await logPortalAudit(actor, 'create_event', 'portal_events', data?.id, { title })
      return NextResponse.json({ event: data }, { status: 201 })
    }

    // ── Create quiz link ────────────────────────────────────────────────────
    if (action === 'create_quiz_link') {
      const courseId = String(body.courseId || '').trim()
      const title = String(body.title || '').trim()
      if (!courseId || !title) {
        return NextResponse.json({ error: 'Thiếu môn học hoặc tên bài kiểm tra.' }, { status: 400 })
      }
      const { data, error } = await db
        .from('portal_quiz_links')
        .insert({
          course_id: courseId,
          title,
          quiz_type: ['practice', 'quiz', 'midterm', 'final'].includes(body.quizType) ? body.quizType : 'quiz',
          exam_id: body.examId || null,
          external_url: sanitizePortalUrl(body.externalUrl),
          max_score: Number(body.maxScore || 10),
          due_at: body.dueAt || null,
          status: 'published',
        })
        .select()
        .maybeSingle()
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      await logPortalAudit(actor, 'create_quiz_link', 'portal_quiz_links', data?.id, { title, courseId })
      return NextResponse.json({ quizLink: data }, { status: 201 })
    }

    // ── Create grade category ───────────────────────────────────────────────
    if (action === 'create_grade_category') {
      const courseId = String(body.courseId || '').trim()
      const name = String(body.name || '').trim()
      const weight = Number(body.weight || 0)
      if (!courseId || !name || !Number.isFinite(weight)) {
        return NextResponse.json({ error: 'Dữ liệu trọng số điểm không hợp lệ.' }, { status: 400 })
      }
      const { data, error } = await db
        .from('portal_grade_categories')
        .insert({
          course_id: courseId,
          name,
          weight: Math.max(0, Math.min(100, weight)),
        })
        .select()
        .maybeSingle()
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      await logPortalAudit(actor, 'create_grade_category', 'portal_grade_categories', data?.id, { name, weight })
      return NextResponse.json({ category: data }, { status: 201 })
    }

    // ── Save feature settings / FEPN utilities ──────────────────────────────
    if (action === 'save_settings') {
      if (actor.portalRole !== 'admin' && actor.portalRole !== 'super_admin') {
        return NextResponse.json({ error: 'Chỉ Admin/Super Admin được thay đổi cài đặt hệ thống.' }, { status: 403 })
      }
      const key = String(body.key || '').trim()
      if (!['fepn_utilities', 'portal_branding'].includes(key)) {
        return NextResponse.json({ error: 'Khóa cấu hình không hợp lệ.' }, { status: 400 })
      }
      const { error } = await db
        .from('portal_feature_settings')
        .upsert(
          {
            key,
            value_json: body.value,
            updated_by: actor.id,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'key' }
        )
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      await logPortalAudit(actor, 'save_settings', 'portal_feature_settings', key, {})
      return NextResponse.json({ ok: true })
    }

    // ── Grant / update portal role ──────────────────────────────────────────
    if (action === 'upsert_role') {
      if (actor.portalRole !== 'super_admin') {
        return NextResponse.json({ error: 'Chỉ Super Admin được phép thay đổi phân quyền.' }, { status: 403 })
      }
      const userId = String(body.userId || '').trim()
      const role = String(body.role || '').trim()
      if (!userId || !['student', 'editor', 'admin', 'super_admin'].includes(role)) {
        return NextResponse.json({ error: 'Thông tin phân quyền không hợp lệ.' }, { status: 400 })
      }
      const { error } = await db
        .from('portal_admin_roles')
        .upsert(
          {
            user_id: userId,
            role,
            granted_by: actor.id,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        )
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      await logPortalAudit(actor, 'upsert_role', 'portal_admin_roles', userId, { role })
      return NextResponse.json({ ok: true })
    }

    return NextResponse.json({ error: `Hành động không được hỗ trợ: ${action}` }, { status: 400 })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi máy chủ.' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  const actor = await requirePortalAdmin(request, 'admin')
  if (!actor) {
    return NextResponse.json({ error: 'Chỉ Admin được phép lưu trữ/xóa mềm dữ liệu.' }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const table = String(searchParams.get('table') || '').trim()
  const id = String(searchParams.get('id') || '').trim()

  const allowedTables = new Set([
    'portal_courses',
    'portal_semesters',
    'portal_modules',
    'portal_module_items',
    'portal_announcements',
    'portal_events',
    'portal_quiz_links',
    'portal_grade_categories',
    'portal_files',
  ])

  if (!allowedTables.has(table) || !id) {
    return NextResponse.json({ error: 'Tham số xóa mềm không hợp lệ.' }, { status: 400 })
  }

  const softDeleteTables = new Set([
    'portal_courses',
    'portal_modules',
    'portal_module_items',
    'portal_announcements',
    'portal_files',
  ])

  const db: any = getSupabaseAdmin()
  const { error } = softDeleteTables.has(table)
    ? await db.from(table).update({ deleted_at: new Date().toISOString() }).eq('id', id)
    : await db.from(table).delete().eq('id', id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  await logPortalAudit(actor, 'soft_delete', table, id, {})
  return NextResponse.json({ ok: true })
}
