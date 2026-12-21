'use client'

import Link from 'next/link'
import React, { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Award,
  Bell,
  BookOpen,
  Calendar,
  Database,
  FileText,
  History,
  LayoutDashboard,
  Loader2,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  Trash2,
  Users,
  Wrench,
} from 'lucide-react'
import { portalFetch, portalGetCached, portalIsFresh } from '@/components/portal/portalClient'
import { COURSE_COLOR_SWATCHES, type FepnUtilityConfig } from '@/lib/portalUtils'

export type PortalAdminSection =
  | 'overview'
  | 'courses'
  | 'semesters'
  | 'quizzes'
  | 'grades'
  | 'announcements'
  | 'events'
  | 'users'
  | 'utilities'
  | 'migration'
  | 'logs'
  | 'settings'

const ADMIN_NAV: Array<{ key: PortalAdminSection; label: string; icon: any }> = [
  { key: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { key: 'courses', label: 'Môn học', icon: BookOpen },
  { key: 'semesters', label: 'Học kỳ', icon: Calendar },
  { key: 'quizzes', label: 'Bài kiểm tra & Liên kết đề', icon: Award },
  { key: 'grades', label: 'Trọng số điểm', icon: FileText },
  { key: 'announcements', label: 'Thông báo', icon: Bell },
  { key: 'events', label: 'Lịch học và lịch thi', icon: Calendar },
  { key: 'users', label: 'Người dùng & Phân quyền', icon: Users },
  { key: 'utilities', label: 'Tiện ích FEPN', icon: Wrench },
  { key: 'migration', label: 'Migration dữ liệu', icon: Database },
  { key: 'logs', label: 'Nhật ký hoạt động', icon: History },
  { key: 'settings', label: 'Cài đặt', icon: Settings },
]

export default function PortalAdminClient({
  initialSection = 'overview',
}: {
  initialSection?: PortalAdminSection
}) {
  const ADMIN_URL = '/api/portal/admin'
  const cachedAdmin = portalGetCached<any>(ADMIN_URL)
  const [section, setSection] = useState<PortalAdminSection>(initialSection)
  const [loading, setLoading] = useState(!cachedAdmin)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<any>(cachedAdmin)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Forms
  const [courseForm, setCourseForm] = useState({ code: '', title: '', faculty: 'ĐHQGHN', academicYear: '2025-2026', color: COURSE_COLOR_SWATCHES[0] as string })
  const [semesterForm, setSemesterForm] = useState({ code: '', name: '', academicYear: '2025-2026', isCurrent: true })
  const [quizForm, setQuizForm] = useState({ courseId: '', title: '', quizType: 'quiz', examId: '', externalUrl: '', maxScore: '10' })
  const [gradeCatForm, setGradeCatForm] = useState({ courseId: '', name: 'Giữa kỳ', weight: '20' })
  const [annForm, setAnnForm] = useState({ courseId: '', title: '', body: '', isPinned: false })
  const [eventForm, setEventForm] = useState({ courseId: '', title: '', eventType: 'exam', startAt: '', location: '' })
  const [roleForm, setRoleForm] = useState({ userId: '', role: 'editor', notes: '' })
  const [utilities, setUtilities] = useState<FepnUtilityConfig[]>(cachedAdmin?.utilities || [])
  const [branding, setBranding] = useState(
    cachedAdmin?.branding || { name: 'VNU Portal', subtitle: '', maintenanceMode: false, allowSelfEnroll: true }
  )
  const [dryRunResult, setDryRunResult] = useState<any>(null)

  const load = async (force = false) => {
    const existing = portalGetCached<any>(ADMIN_URL)
    if (!existing) setLoading(true)
    setError(null)
    if (!force && existing && portalIsFresh(ADMIN_URL, 30_000)) {
      setData(existing)
      setLoading(false)
      return
    }
    const res = await portalFetch(ADMIN_URL)
    if (!res.ok || !res.data) {
      if (!existing) setError(res.error || 'Bạn không có quyền truy cập Portal Admin.')
    } else {
      setData(res.data)
      setUtilities(res.data.utilities || [])
      if (res.data.branding) setBranding(res.data.branding)
    }
    setLoading(false)
  }

  useEffect(() => {
    void load(false)
  }, [])

  const postAction = async (payload: Record<string, any>, successMsg: string) => {
    setBusy(true)
    setNotice(null)
    const res = await portalFetch('/api/portal/admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    setBusy(false)
    if (!res.ok) {
      setNotice(`Lỗi: ${res.error || 'Không thể thực hiện thao tác.'}`)
      return null
    }
    setNotice(successMsg)
    await load(true)
    return res.data
  }

  const softDelete = async (table: string, id: string) => {
    if (!confirm('Bạn có chắc muốn lưu trữ (xóa mềm) mục này?')) return
    setBusy(true)
    const res = await portalFetch(`/api/portal/admin?table=${encodeURIComponent(table)}&id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
    setBusy(false)
    if (!res.ok) setNotice(`Lỗi: ${res.error}`)
    else {
      setNotice('Đã lưu trữ (xóa mềm) thành công.')
      await load(true)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F7F5] flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#166534]" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#F4F7F5] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-[#E2E8E4] bg-white p-6 text-center">
          <Shield className="mx-auto h-8 w-8 text-[#DC2626]" />
          <h1 className="mt-3 text-lg font-bold text-[#1F2937]">Không có quyền quản trị</h1>
          <p className="mt-1 text-sm text-[#64748B]">{error}</p>
          <p className="mt-2 text-xs text-[#64748B]">Lưu ý: Email <code>@vnu.edu.vn</code> không mặc nhiên cấp quyền quản trị.</p>
          <Link href="/portal" className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#166534] px-4 py-2 text-sm font-semibold text-white">
            <ArrowLeft className="h-4 w-4" /> Về VNU Portal
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-[#1F2937] flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex w-[248px] shrink-0 flex-col bg-[#14532D] text-white sticky top-0 h-screen">
        <div className="border-b border-white/10 p-4">
          <div className="text-sm font-bold">Portal Admin</div>
          <div className="text-[11px] text-[#DCFCE7]/80">Vai trò: {data.actor.portalRole}</div>
        </div>
        <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon
            const active = section === item.key
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSection(item.key)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors text-left ${
                  active ? 'bg-white text-[#14532D] font-bold' : 'text-[#DCFCE7]/85 hover:bg-white/10'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>
        <div className="border-t border-white/10 p-2 space-y-1">
          <Link href="/portal" className="flex items-center gap-2 rounded-lg bg-[#166534] px-3 py-2 text-xs font-semibold hover:bg-[#15803D]">
            <ArrowLeft className="h-4 w-4" /> Về VNU Portal
          </Link>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 p-4 lg:p-6 space-y-4">
        <header className="rounded-xl border border-[#E2E8E4] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold text-[#14532D]">
              {ADMIN_NAV.find((n) => n.key === section)?.label || 'Portal Admin'}
            </h1>
            <p className="text-xs text-[#64748B]">{data.actor.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => load(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8E4] px-3 py-1.5 text-xs font-semibold hover:bg-[#F4F7F5]"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Làm mới
            </button>
            <Link href="/portal" className="lg:hidden rounded-lg bg-[#166534] px-3 py-1.5 text-xs font-semibold text-white">
              Về Portal
            </Link>
          </div>
        </header>

        {/* Mobile nav */}
        <div className="flex lg:hidden gap-1.5 overflow-x-auto pb-1">
          {ADMIN_NAV.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setSection(item.key)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium ${
                section === item.key ? 'bg-[#166534] text-white' : 'bg-white border border-[#E2E8E4] text-[#64748B]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {!data.schemaReady && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
            Schema <code>migrations/028_vnu_portal_schema.sql</code> chưa được áp dụng lên Supabase. Vui lòng chạy migration trên Supabase SQL Editor trước khi lưu mới hoặc thực thi migration dữ liệu.
          </div>
        )}

        {notice && (
          <div className="rounded-lg border border-[#E2E8E4] bg-white px-4 py-2.5 text-xs font-medium text-[#14532D]">
            {notice}
          </div>
        )}

        {/* ── OVERVIEW ───────────────────────────────────────────────────── */}
        {section === 'overview' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Môn học Portal', value: data.stats.portalCourses },
              { label: 'Môn học FEPN gốc', value: data.stats.fepnSubjects },
              { label: 'Tài liệu FEPN gốc', value: data.stats.fepnMaterials },
              { label: 'Môn học ĐHQGHN gốc', value: data.stats.vnuSubjects },
              { label: 'Đề thi SenExam', value: data.stats.senExams },
              { label: 'Học kỳ', value: data.stats.semesters },
              { label: 'Thông báo', value: data.stats.announcements },
              { label: 'Sự kiện / Lịch', value: data.stats.events },
            ].map((card) => (
              <div key={card.label} className="rounded-xl border border-[#E2E8E4] bg-white p-4">
                <div className="text-2xl font-bold text-[#166534]">{card.value}</div>
                <div className="mt-1 text-xs text-[#64748B]">{card.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* ── COURSES ────────────────────────────────────────────────────── */}
        {section === 'courses' && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                postAction({ action: 'create_course', ...courseForm }, 'Đã tạo môn học mới.')
              }}
              className="rounded-xl border border-[#E2E8E4] bg-white p-4 grid grid-cols-1 sm:grid-cols-5 gap-2.5"
            >
              <input value={courseForm.code} onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })} placeholder="Mã môn (VD: MAT1041)" className="rounded-lg border border-[#E2E8E4] px-3 py-1.5 text-sm" required />
              <input value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} placeholder="Tên môn học" className="rounded-lg border border-[#E2E8E4] px-3 py-1.5 text-sm sm:col-span-2" required />
              <input value={courseForm.academicYear} onChange={(e) => setCourseForm({ ...courseForm, academicYear: e.target.value })} placeholder="Năm học" className="rounded-lg border border-[#E2E8E4] px-3 py-1.5 text-sm" />
              <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#166534] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#14532D]">
                <Plus className="h-4 w-4" /> Thêm môn
              </button>
            </form>
            <div className="overflow-x-auto rounded-xl border border-[#E2E8E4] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8E4] bg-[#F4F7F5] text-xs uppercase text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2.5">Mã</th>
                    <th className="px-4 py-2.5">Tên môn</th>
                    <th className="px-4 py-2.5">Nguồn</th>
                    <th className="px-4 py-2.5">Trạng thái</th>
                    <th className="px-4 py-2.5 text-right">Lưu trữ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8E4]">
                  {data.courses.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-6 text-center text-xs text-[#64748B]">Chưa có môn học trong bảng portal_courses.</td></tr>
                  ) : data.courses.map((c: any) => (
                    <tr key={c.id}>
                      <td className="px-4 py-2.5 font-bold text-[#14532D]">{c.code}</td>
                      <td className="px-4 py-2.5">{c.title}</td>
                      <td className="px-4 py-2.5 text-xs text-[#64748B]">{c.source_table || 'manual'}</td>
                      <td className="px-4 py-2.5 text-xs">{c.status}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button type="button" onClick={() => softDelete('portal_courses', c.id)} className="text-[#DC2626] hover:opacity-75">
                          <Trash2 className="h-4 w-4 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── SEMESTERS ──────────────────────────────────────────────────── */}
        {section === 'semesters' && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                postAction({ action: 'create_semester', ...semesterForm }, 'Đã tạo học kỳ.')
              }}
              className="rounded-xl border border-[#E2E8E4] bg-white p-4 grid grid-cols-1 sm:grid-cols-4 gap-2.5"
            >
              <input value={semesterForm.code} onChange={(e) => setSemesterForm({ ...semesterForm, code: e.target.value })} placeholder="Mã (VD: 2025-1)" className="rounded-lg border border-[#E2E8E4] px-3 py-1.5 text-sm" required />
              <input value={semesterForm.name} onChange={(e) => setSemesterForm({ ...semesterForm, name: e.target.value })} placeholder="Tên học kỳ" className="rounded-lg border border-[#E2E8E4] px-3 py-1.5 text-sm" required />
              <input value={semesterForm.academicYear} onChange={(e) => setSemesterForm({ ...semesterForm, academicYear: e.target.value })} placeholder="Năm học" className="rounded-lg border border-[#E2E8E4] px-3 py-1.5 text-sm" />
              <button type="submit" disabled={busy} className="rounded-lg bg-[#166534] px-3 py-1.5 text-sm font-semibold text-white">Thêm học kỳ</button>
            </form>
            <div className="rounded-xl border border-[#E2E8E4] bg-white divide-y divide-[#E2E8E4]">
              {data.semesters.map((s: any) => (
                <div key={s.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <div><strong>{s.code}</strong> — {s.name} ({s.academic_year})</div>
                  <button type="button" onClick={() => softDelete('portal_semesters', s.id)} className="text-[#DC2626]"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── QUIZZES ────────────────────────────────────────────────────── */}
        {section === 'quizzes' && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              postAction({ action: 'create_quiz_link', ...quizForm }, 'Đã liên kết bài kiểm tra với môn học.')
            }}
            className="rounded-xl border border-[#E2E8E4] bg-white p-4 space-y-3 max-w-2xl"
          >
            <h2 className="text-sm font-bold text-[#14532D]">Liên kết đề thi SenExam vào môn học</h2>
            <select value={quizForm.courseId} onChange={(e) => setQuizForm({ ...quizForm, courseId: e.target.value })} className="w-full rounded-lg border border-[#E2E8E4] px-3 py-2 text-sm" required>
              <option value="">-- Chọn môn học --</option>
              {data.courses.map((c: any) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}
            </select>
            <input value={quizForm.title} onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })} placeholder="Tên hiển thị (VD: Quiz chương 1)" className="w-full rounded-lg border border-[#E2E8E4] px-3 py-2 text-sm" required />
            <select value={quizForm.examId} onChange={(e) => setQuizForm({ ...quizForm, examId: e.target.value })} className="w-full rounded-lg border border-[#E2E8E4] px-3 py-2 text-sm">
              <option value="">-- Chọn đề thi SenExam (hoặc nhập URL bên dưới) --</option>
              {data.exams.map((ex: any) => <option key={ex.id} value={ex.id}>{ex.title}</option>)}
            </select>
            <input value={quizForm.externalUrl} onChange={(e) => setQuizForm({ ...quizForm, externalUrl: e.target.value })} placeholder="Hoặc đường dẫn ngoài (/new-exams/...)" className="w-full rounded-lg border border-[#E2E8E4] px-3 py-2 text-sm" />
            <button type="submit" disabled={busy} className="rounded-lg bg-[#166534] px-4 py-2 text-sm font-semibold text-white">Lưu liên kết bài kiểm tra</button>
          </form>
        )}

        {/* ── GRADES WEIGHTS ─────────────────────────────────────────────── */}
        {section === 'grades' && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              postAction({ action: 'create_grade_category', ...gradeCatForm }, 'Đã thêm nhóm trọng số điểm.')
            }}
            className="rounded-xl border border-[#E2E8E4] bg-white p-4 space-y-3 max-w-xl"
          >
            <h2 className="text-sm font-bold text-[#14532D]">Cấu hình trọng số điểm theo môn</h2>
            <select value={gradeCatForm.courseId} onChange={(e) => setGradeCatForm({ ...gradeCatForm, courseId: e.target.value })} className="w-full rounded-lg border border-[#E2E8E4] px-3 py-2 text-sm" required>
              <option value="">-- Chọn môn học --</option>
              {data.courses.map((c: any) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}
            </select>
            <input value={gradeCatForm.name} onChange={(e) => setGradeCatForm({ ...gradeCatForm, name: e.target.value })} placeholder="Tên nhóm (VD: Thường xuyên, Giữa kỳ, Cuối kỳ)" className="w-full rounded-lg border border-[#E2E8E4] px-3 py-2 text-sm" required />
            <input type="number" min={0} max={100} value={gradeCatForm.weight} onChange={(e) => setGradeCatForm({ ...gradeCatForm, weight: e.target.value })} placeholder="Trọng số (%)" className="w-full rounded-lg border border-[#E2E8E4] px-3 py-2 text-sm" required />
            <button type="submit" disabled={busy} className="rounded-lg bg-[#166534] px-4 py-2 text-sm font-semibold text-white">Lưu trọng số</button>
          </form>
        )}

        {/* ── ANNOUNCEMENTS ──────────────────────────────────────────────── */}
        {section === 'announcements' && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                postAction({ action: 'create_announcement', ...annForm }, 'Đã đăng thông báo.')
              }}
              className="rounded-xl border border-[#E2E8E4] bg-white p-4 space-y-2.5 max-w-2xl"
            >
              <select value={annForm.courseId} onChange={(e) => setAnnForm({ ...annForm, courseId: e.target.value })} className="w-full rounded-lg border border-[#E2E8E4] px-3 py-1.5 text-sm">
                <option value="">Thông báo toàn hệ thống VNU Portal</option>
                {data.courses.map((c: any) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}
              </select>
              <input value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} placeholder="Tiêu đề thông báo" className="w-full rounded-lg border border-[#E2E8E4] px-3 py-1.5 text-sm" required />
              <textarea value={annForm.body} onChange={(e) => setAnnForm({ ...annForm, body: e.target.value })} rows={3} placeholder="Nội dung thông báo..." className="w-full rounded-lg border border-[#E2E8E4] px-3 py-1.5 text-sm" required />
              <label className="inline-flex items-center gap-2 text-xs">
                <input type="checkbox" checked={annForm.isPinned} onChange={(e) => setAnnForm({ ...annForm, isPinned: e.target.checked })} />
                Ghim thông báo quan trọng
              </label>
              <div>
                <button type="submit" disabled={busy} className="rounded-lg bg-[#166534] px-4 py-1.5 text-sm font-semibold text-white">Đăng thông báo</button>
              </div>
            </form>
          </div>
        )}

        {/* ── EVENTS ─────────────────────────────────────────────────────── */}
        {section === 'events' && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              postAction({ action: 'create_event', ...eventForm }, 'Đã thêm sự kiện lịch.')
            }}
            className="rounded-xl border border-[#E2E8E4] bg-white p-4 space-y-2.5 max-w-2xl"
          >
            <input value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} placeholder="Tên sự kiện / lịch thi" className="w-full rounded-lg border border-[#E2E8E4] px-3 py-1.5 text-sm" required />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select value={eventForm.eventType} onChange={(e) => setEventForm({ ...eventForm, eventType: e.target.value })} className="rounded-lg border border-[#E2E8E4] px-3 py-1.5 text-sm">
                <option value="class">Lịch học</option>
                <option value="exam">Lịch thi</option>
                <option value="assignment">Hạn bài tập</option>
                <option value="quiz">Bài kiểm tra</option>
                <option value="fepn">Sự kiện FEPN</option>
              </select>
              <input type="datetime-local" value={eventForm.startAt} onChange={(e) => setEventForm({ ...eventForm, startAt: e.target.value })} className="rounded-lg border border-[#E2E8E4] px-3 py-1.5 text-sm" required />
            </div>
            <input value={eventForm.location} onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })} placeholder="Địa điểm / phòng thi (tùy chọn)" className="w-full rounded-lg border border-[#E2E8E4] px-3 py-1.5 text-sm" />
            <button type="submit" disabled={busy} className="rounded-lg bg-[#166534] px-4 py-1.5 text-sm font-semibold text-white">Thêm vào lịch</button>
          </form>
        )}

        {/* ── USERS & ROLES ──────────────────────────────────────────────── */}
        {section === 'users' && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                postAction({ action: 'upsert_role', ...roleForm }, 'Đã cập nhật quyền Portal.')
              }}
              className="rounded-xl border border-[#E2E8E4] bg-white p-4 grid grid-cols-1 sm:grid-cols-4 gap-2.5"
            >
              <input value={roleForm.userId} onChange={(e) => setRoleForm({ ...roleForm, userId: e.target.value })} placeholder="UUID tài khoản Supabase" className="rounded-lg border border-[#E2E8E4] px-3 py-1.5 text-sm sm:col-span-2" required />
              <select value={roleForm.role} onChange={(e) => setRoleForm({ ...roleForm, role: e.target.value })} className="rounded-lg border border-[#E2E8E4] px-3 py-1.5 text-sm">
                <option value="student">Student</option>
                <option value="editor">Editor</option>
                <option value="admin">Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
              <button type="submit" disabled={busy} className="rounded-lg bg-[#166534] px-3 py-1.5 text-sm font-semibold text-white">Cấp quyền</button>
            </form>
            <div className="rounded-xl border border-[#E2E8E4] bg-white divide-y divide-[#E2E8E4]">
              {data.roles.length === 0 ? (
                <p className="p-4 text-xs text-[#64748B]">Chưa có phân quyền riêng nào trong portal_admin_roles.</p>
              ) : data.roles.map((r: any) => (
                <div key={r.user_id || r.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <div>
                    <div className="font-semibold">{r.profiles?.full_name || r.user_id}</div>
                    <div className="text-xs text-[#64748B]">{r.notes || r.user_id}</div>
                  </div>
                  <span className="rounded bg-[#DCFCE7] px-2 py-0.5 text-xs font-bold text-[#14532D]">{r.role}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── FEPN UTILITIES ─────────────────────────────────────────────── */}
        {section === 'utilities' && (
          <div className="rounded-xl border border-[#E2E8E4] bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#14532D]">Cấu hình tiện ích FEPN hiển thị ở Sidebar</h2>
              <button
                type="button"
                disabled={busy}
                onClick={() => postAction({ action: 'save_settings', key: 'fepn_utilities', value: utilities }, 'Đã lưu cấu hình tiện ích FEPN.')}
                className="rounded-lg bg-[#166534] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Lưu cấu hình
              </button>
            </div>
            <div className="divide-y divide-[#E2E8E4]">
              {utilities.map((u, idx) => (
                <div key={u.id} className="py-2.5 flex flex-wrap items-center gap-3">
                  <input
                    type="checkbox"
                    checked={u.enabled}
                    onChange={(e) => {
                      const next = [...utilities]
                      next[idx] = { ...u, enabled: e.target.checked }
                      setUtilities(next)
                    }}
                  />
                  <input
                    value={u.label}
                    onChange={(e) => {
                      const next = [...utilities]
                      next[idx] = { ...u, label: e.target.value }
                      setUtilities(next)
                    }}
                    className="rounded border border-[#E2E8E4] px-2 py-1 text-sm font-medium w-48"
                  />
                  <span className="text-xs text-[#64748B] flex-1">{u.href}</span>
                  <input
                    type="number"
                    value={u.sortOrder}
                    onChange={(e) => {
                      const next = [...utilities]
                      next[idx] = { ...u, sortOrder: Number(e.target.value) }
                      setUtilities(next)
                    }}
                    className="w-16 rounded border border-[#E2E8E4] px-2 py-1 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── MIGRATION ──────────────────────────────────────────────────── */}
        {section === 'migration' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#E2E8E4] bg-white p-5 space-y-3">
              <h2 className="text-base font-bold text-[#14532D]">Đồng bộ dữ liệu FEPN & ĐHQGHN (Idempotent)</h2>
              <p className="text-xs text-[#64748B]">
                Kiểm kê trực tiếp: <strong>{data.stats.fepnSubjects}</strong> môn học FEPN, <strong>{data.stats.fepnMaterials}</strong> tài liệu FEPN, <strong>{data.stats.vnuSubjects}</strong> môn học ĐHQGHN. Thao tác này không xóa dữ liệu cũ và an toàn khi chạy lại nhiều lần.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    const res = await postAction({ action: 'migration_dry_run' }, 'Đã hoàn tất chạy thử (Dry-run).')
                    if (res?.preview) setDryRunResult(res.preview)
                  }}
                  className="rounded-lg border border-[#166534] px-4 py-2 text-xs font-semibold text-[#166534] hover:bg-[#DCFCE7]"
                >
                  Chạy thử (Dry-run)
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    if (!confirm('Thực thi migration idempotent vào các bảng portal_*? Dữ liệu FEPN/VNU gốc sẽ KHÔNG bị xóa.')) return
                    await postAction({ action: 'migration_execute' }, 'Đã hoàn tất migration dữ liệu.')
                  }}
                  className="rounded-lg bg-[#166534] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
                >
                  Thực thi Migration
                </button>
              </div>
              {dryRunResult && (
                <pre className="mt-3 overflow-x-auto rounded-lg bg-[#F4F7F5] p-3 text-xs border border-[#E2E8E4]">
                  {JSON.stringify(dryRunResult, null, 2)}
                </pre>
              )}
            </div>
          </div>
        )}

        {/* ── LOGS ───────────────────────────────────────────────────────── */}
        {section === 'logs' && (
          <div className="overflow-x-auto rounded-xl border border-[#E2E8E4] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E8E4] bg-[#F4F7F5] uppercase text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5">Thời gian</th>
                  <th className="px-4 py-2.5">Người thực hiện</th>
                  <th className="px-4 py-2.5">Hành động</th>
                  <th className="px-4 py-2.5">Đối tượng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E4]">
                {data.logs.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-6 text-center text-[#64748B]">Chưa có nhật ký hoạt động.</td></tr>
                ) : data.logs.map((l: any) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2">{new Date(l.created_at).toLocaleString('vi-VN')}</td>
                    <td className="px-4 py-2">{l.actor_email || l.actor_id}</td>
                    <td className="px-4 py-2 font-semibold text-[#14532D]">{l.action}</td>
                    <td className="px-4 py-2 text-[#64748B]">{l.source_type}: {l.source_id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── SETTINGS ───────────────────────────────────────────────────── */}
        {section === 'settings' && (
          <div className="rounded-xl border border-[#E2E8E4] bg-white p-4 space-y-3 max-w-xl">
            <h2 className="text-sm font-bold text-[#14532D]">Cài đặt hiển thị VNU Portal</h2>
            <input value={branding.name} onChange={(e) => setBranding({ ...branding, name: e.target.value })} placeholder="Tên Portal" className="w-full rounded-lg border border-[#E2E8E4] px-3 py-2 text-sm" />
            <input value={branding.subtitle} onChange={(e) => setBranding({ ...branding, subtitle: e.target.value })} placeholder="Mô tả ngắn" className="w-full rounded-lg border border-[#E2E8E4] px-3 py-2 text-sm" />
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={branding.maintenanceMode} onChange={(e) => setBranding({ ...branding, maintenanceMode: e.target.checked })} />
              Bật chế độ bảo trì
            </label>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={branding.allowSelfEnroll} onChange={(e) => setBranding({ ...branding, allowSelfEnroll: e.target.checked })} />
              Cho phép sinh viên tự đăng ký môn học
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={() => postAction({ action: 'save_settings', key: 'portal_branding', value: branding }, 'Đã lưu cài đặt Portal.')}
              className="rounded-lg bg-[#166534] px-4 py-2 text-sm font-semibold text-white"
            >
              Lưu cài đặt
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
