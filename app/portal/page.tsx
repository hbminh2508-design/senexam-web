'use client'

import Link from 'next/link'
import React, { useMemo, useState } from 'react'
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  EyeOff,
  FileText,
  FolderOpen,
  MoreVertical,
  Pin,
  Search,
} from 'lucide-react'
import PortalAccessGuard from '@/components/portal/PortalAccessGuard'
import PortalShell from '@/components/portal/PortalShell'
import { portalFetch } from '@/components/portal/portalClient'
import { COURSE_COLOR_SWATCHES, getGradeSourceLabel } from '@/lib/portalUtils'

export default function VnuPortalDashboardPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'active' | 'completed' | 'all' | 'hidden'>('active')
  const [semesterFilter, setSemesterFilter] = useState('')
  const [yearFilter, setYearFilter] = useState('')
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const handleCustomize = async (
    courseId: string,
    payload: { isPinned?: boolean; isHidden?: boolean; customColor?: string },
    reload: () => void
  ) => {
    setOpenMenuId(null)
    const res = await portalFetch('/api/portal/overview', {
      method: 'POST',
      body: JSON.stringify({ courseId, ...payload }),
    })
    if (!res.ok) {
      setNotice(res.error || 'Chưa thể lưu tùy chỉnh môn học.')
      return
    }
    setNotice(null)
    reload()
  }

  return (
    <PortalAccessGuard>
      {(ctx, reload) => {
        const years = Array.from(
          new Set(
            ctx.courses
              .map((c: any) => String(c.academic_year || '').trim())
              .filter(Boolean)
          )
        )

        const filteredCourses = ctx.courses.filter((c: any) => {
          if (statusFilter === 'active' && (c.isHidden || c.enrollmentStatus === 'completed')) return false
          if (statusFilter === 'completed' && c.enrollmentStatus !== 'completed' && c.progressPercent !== 100) return false
          if (statusFilter === 'hidden' && !c.isHidden) return false
          if (semesterFilter && String(c.semester_id || '') !== semesterFilter) return false
          if (yearFilter && String(c.academic_year || '') !== yearFilter) return false
          const q = search.trim().toLowerCase()
          if (q) {
            const hay = `${c.title || ''} ${c.code || ''} ${c.faculty || ''}`.toLowerCase()
            return hay.includes(q)
          }
          return true
        })

        return (
          <PortalShell
            actor={ctx.actor}
            utilities={ctx.utilities}
            unreadCount={ctx.announcements.length}
          >
            <div className="space-y-5">
              {/* Modern Hero Welcome Banner */}
              <div className="relative overflow-hidden rounded-2xl border border-[#E2E8E4] bg-white p-6 shadow-sm">
                <div className="absolute inset-x-0 top-0 h-1 bg-[#166534]" />
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-[#86EFAC]/70 bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-[#14532D]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                      VNU Learning Portal • Tích hợp native trên SenExam
                    </div>
                    <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#14532D]">
                      Xin chào, {ctx.actor.fullName}
                    </h1>
                    <p className="mt-1 text-sm text-[#64748B] max-w-2xl">
                      {ctx.branding.subtitle}
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-3 shrink-0">
                    <div className="rounded-xl border border-[#E2E8E4] bg-[#F4F7F5] px-4 py-3 text-center">
                      <div className="text-xl font-extrabold text-[#166534] tabular-nums">{ctx.stats.courseCount}</div>
                      <div className="mt-0.5 text-[11px] font-medium text-[#64748B]">Môn học</div>
                    </div>
                    <div className="rounded-xl border border-[#E2E8E4] bg-[#F4F7F5] px-4 py-3 text-center">
                      <div className="text-xl font-extrabold text-[#166534] tabular-nums">
                        {ctx.stats.overallProgress !== null ? `${ctx.stats.overallProgress}%` : '—'}
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-[#64748B]">Tiến độ</div>
                    </div>
                    <div className="rounded-xl border border-[#E2E8E4] bg-[#F4F7F5] px-4 py-3 text-center">
                      <div className="text-xl font-extrabold text-[#166534] tabular-nums">{ctx.stats.upcomingEventsCount}</div>
                      <div className="mt-0.5 text-[11px] font-medium text-[#64748B]">Sắp tới</div>
                    </div>
                  </div>
                </div>
              </div>

              {ctx.dataSource === 'legacy_fallback' && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                  Đang hiển thị dữ liệu thực trực tiếp từ kho học liệu <strong>ĐHQGHN (vnu_subjects)</strong> và <strong>FEPN (fepn_subjects)</strong>. Quản trị viên có thể chạy đồng bộ trong <strong>Quản trị Portal → Migration dữ liệu</strong> sau khi áp dụng schema <code>028_vnu_portal_schema.sql</code>.
                </div>
              )}

              {notice && (
                <div className="rounded-lg border border-[#E2E8E4] bg-white px-4 py-2.5 text-xs text-[#D97706]">
                  {notice}
                </div>
              )}

              {/* Main grid: Courses + Activity sidebar */}
              <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5 items-start">
                {/* Left: Courses */}
                <div className="space-y-4">
                  {/* Filters */}
                  <div className="rounded-xl border border-[#E2E8E4] bg-white p-3 flex flex-wrap items-center gap-2.5">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Tìm kiếm theo tên hoặc mã học phần..."
                        className="w-full rounded-lg border border-[#E2E8E4] bg-[#F4F7F5] py-1.5 pl-9 pr-3 text-sm text-[#1F2937] focus:border-[#166534] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as any)}
                      className="rounded-lg border border-[#E2E8E4] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1F2937]"
                    >
                      <option value="active">Đang học</option>
                      <option value="completed">Đã hoàn thành</option>
                      <option value="all">Tất cả</option>
                      <option value="hidden">Đã ẩn</option>
                    </select>
                    {ctx.semesters.length > 0 && (
                      <select
                        value={semesterFilter}
                        onChange={(e) => setSemesterFilter(e.target.value)}
                        className="rounded-lg border border-[#E2E8E4] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1F2937]"
                      >
                        <option value="">Tất cả học kỳ</option>
                        {ctx.semesters.map((s: any) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    )}
                    {years.length > 0 && (
                      <select
                        value={yearFilter}
                        onChange={(e) => setYearFilter(e.target.value)}
                        className="rounded-lg border border-[#E2E8E4] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1F2937]"
                      >
                        <option value="">Tất cả năm học</option>
                        {years.map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    )}
                  </div>

                  {/* Course grid */}
                  {filteredCourses.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#E2E8E4] bg-white p-10 text-center">
                      <BookOpen className="mx-auto h-8 w-8 text-[#64748B]" />
                      <p className="mt-2 text-sm font-semibold text-[#1F2937]">Chưa có môn học phù hợp</p>
                      <p className="mt-1 text-xs text-[#64748B]">Thử thay đổi bộ lọc hoặc liên hệ quản trị viên Portal để thêm học phần.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredCourses.map((course: any) => (
                        <article
                          key={course.id}
                          className="group relative flex flex-col rounded-2xl border border-[#E2E8E4] bg-white overflow-hidden shadow-[0_1px_2px_rgba(20,83,45,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#166534]/40 hover:shadow-md"
                        >
                          <div
                            className="h-24 p-3.5 flex items-start justify-between text-white relative overflow-hidden"
                            style={{ backgroundColor: course.color || '#166534' }}
                          >
                            <div className="min-w-0 flex flex-wrap items-center gap-1.5 z-10">
                              <span className="inline-block rounded-md bg-black/25 backdrop-blur-xs px-2 py-0.5 text-[10px] font-bold tracking-wider">
                                {course.code || 'VNU'}
                              </span>
                              {course.source_table === 'fepn_subjects' && (
                                <span className="inline-block rounded-md bg-white/20 px-1.5 py-0.5 text-[9px] font-semibold">
                                  FEPN
                                </span>
                              )}
                              {course.source_table === 'vnu_subjects' && (
                                <span className="inline-block rounded-md bg-white/20 px-1.5 py-0.5 text-[9px] font-semibold">
                                  ĐHQGHN
                                </span>
                              )}
                              {course.isPinned && (
                                <span className="inline-flex items-center gap-0.5 rounded-md bg-white/25 px-1.5 py-0.5 text-[10px] font-semibold">
                                  <Pin className="h-2.5 w-2.5" /> Ghim
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setOpenMenuId(openMenuId === course.id ? null : course.id)}
                              className="z-10 rounded-md p-1 hover:bg-black/20 transition-colors"
                              aria-label="Tùy chọn môn học"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>
                          </div>

                          {/* Card menu */}
                          {openMenuId === course.id && (
                            <div className="absolute right-2 top-11 z-20 w-48 rounded-lg border border-[#E2E8E4] bg-white p-2 shadow-lg text-xs">
                              <button
                                type="button"
                                onClick={() => handleCustomize(course.id, { isPinned: !course.isPinned }, reload)}
                                className="flex w-full items-center gap-2 rounded px-2 py-1.5 hover:bg-[#F4F7F5] text-left"
                              >
                                <Pin className="h-3.5 w-3.5 text-[#166534]" />
                                {course.isPinned ? 'Bỏ ghim môn học' : 'Ghim lên đầu'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCustomize(course.id, { isHidden: !course.isHidden }, reload)}
                                className="flex w-full items-center gap-2 rounded px-2 py-1.5 hover:bg-[#F4F7F5] text-left"
                              >
                                <EyeOff className="h-3.5 w-3.5 text-[#64748B]" />
                                {course.isHidden ? 'Hiện lại môn học' : 'Ẩn khỏi Dashboard'}
                              </button>
                              <Link
                                href={`/portal/courses/${course.id}/syllabus`}
                                className="flex w-full items-center gap-2 rounded px-2 py-1.5 hover:bg-[#F4F7F5]"
                              >
                                <FileText className="h-3.5 w-3.5 text-[#64748B]" />
                                Xem thông tin môn
                              </Link>
                              <div className="mt-1.5 border-t border-[#E2E8E4] pt-1.5">
                                <p className="px-2 pb-1 text-[10px] text-[#64748B]">Đổi màu đại diện</p>
                                <div className="flex flex-wrap gap-1.5 px-2">
                                  {COURSE_COLOR_SWATCHES.map((swatch) => (
                                    <button
                                      key={swatch}
                                      type="button"
                                      onClick={() => handleCustomize(course.id, { customColor: swatch }, reload)}
                                      className="h-4 w-4 rounded-full border border-black/15"
                                      style={{ backgroundColor: swatch }}
                                      aria-label={`Chọn màu ${swatch}`}
                                    />
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}

                          <div className="flex-1 p-3.5 flex flex-col">
                            <Link
                              href={`/portal/courses/${course.id}`}
                              className="font-bold text-sm text-[#1F2937] hover:text-[#166534] line-clamp-2"
                            >
                              {course.title}
                            </Link>
                            <p className="mt-1 text-[11px] text-[#64748B] truncate">
                              {course.faculty || 'ĐHQGHN'}
                              {course.academic_year ? ` • ${course.academic_year}` : ''}
                            </p>

                            {course.materialStats && course.materialStats.total > 0 && (
                              <div className="mt-2.5 flex flex-wrap gap-1 text-[10px] font-semibold">
                                {course.materialStats.slides > 0 && (
                                  <span className="rounded-md bg-[#DCFCE7] px-1.5 py-0.5 text-[#14532D]">
                                    {course.materialStats.slides} Slide
                                  </span>
                                )}
                                {course.materialStats.exercises > 0 && (
                                  <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-amber-800 border border-amber-200/70">
                                    {course.materialStats.exercises} Bài tập
                                  </span>
                                )}
                                {course.materialStats.videos > 0 && (
                                  <span className="rounded-md bg-sky-50 px-1.5 py-0.5 text-sky-800 border border-sky-200/70">
                                    {course.materialStats.videos} Video
                                  </span>
                                )}
                                {course.materialStats.exams > 0 && (
                                  <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-rose-800 border border-rose-200/70">
                                    {course.materialStats.exams} Đề thi
                                  </span>
                                )}
                                {course.materialStats.recordings > 0 && (
                                  <span className="rounded-md bg-purple-50 px-1.5 py-0.5 text-purple-800 border border-purple-200/70">
                                    {course.materialStats.recordings} Ghi âm
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Progress */}
                            <div className="mt-3">
                              <div className="flex items-center justify-between text-[11px] text-[#64748B] mb-1">
                                <span>Tiến độ</span>
                                <span className="font-semibold text-[#166534]">
                                  {course.progressPercent !== null ? `${course.progressPercent}%` : 'Chưa có dữ liệu'}
                                </span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-[#F4F7F5] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#166534]"
                                  style={{ width: `${course.progressPercent ?? 0}%` }}
                                />
                              </div>
                            </div>

                            {/* Quick links */}
                            <div className="mt-3.5 pt-2.5 border-t border-[#E2E8E4] flex items-center justify-between text-[#64748B]">
                              <div className="flex items-center gap-1">
                                <Link
                                  href={`/portal/courses/${course.id}/announcements`}
                                  title="Thông báo"
                                  className="relative rounded p-1.5 hover:bg-[#F4F7F5] hover:text-[#166534]"
                                >
                                  <Bell className="h-4 w-4" />
                                  {course.unreadAnnouncements > 0 && (
                                    <span className="absolute -right-0.5 -top-0.5 h-3.5 min-w-[14px] rounded-full bg-[#DC2626] px-1 text-[9px] font-bold text-white flex items-center justify-center">
                                      {course.unreadAnnouncements}
                                    </span>
                                  )}
                                </Link>
                                <Link
                                  href={`/portal/courses/${course.id}/assignments`}
                                  title="Bài tập"
                                  className="rounded p-1.5 hover:bg-[#F4F7F5] hover:text-[#166534]"
                                >
                                  <FileText className="h-4 w-4" />
                                </Link>
                                <Link
                                  href={`/portal/courses/${course.id}/quizzes`}
                                  title="Bài kiểm tra"
                                  className="rounded p-1.5 hover:bg-[#F4F7F5] hover:text-[#166534]"
                                >
                                  <Award className="h-4 w-4" />
                                </Link>
                                <Link
                                  href={`/portal/courses/${course.id}/files`}
                                  title="Tài liệu"
                                  className="rounded p-1.5 hover:bg-[#F4F7F5] hover:text-[#166534]"
                                >
                                  <FolderOpen className="h-4 w-4" />
                                </Link>
                              </div>
                              <Link
                                href={`/portal/courses/${course.id}`}
                                className="text-[11px] font-semibold text-[#166534] hover:underline"
                              >
                                Vào học
                              </Link>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right: Activity panel */}
                <aside className="space-y-4">
                  {/* Upcoming events */}
                  <div className="rounded-xl border border-[#E2E8E4] bg-white p-4">
                    <div className="flex items-center justify-between border-b border-[#E2E8E4] pb-2">
                      <h2 className="text-sm font-bold text-[#14532D] flex items-center gap-1.5">
                        <Calendar className="h-4 w-4" /> Sắp diễn ra
                      </h2>
                      <Link href="/portal/calendar" className="text-[11px] font-semibold text-[#166534] hover:underline">
                        Xem lịch
                      </Link>
                    </div>
                    {ctx.events.length === 0 ? (
                      <p className="mt-3 text-xs text-[#64748B]">Không có lịch học, lịch thi hay hạn nộp nào sắp tới.</p>
                    ) : (
                      <ul className="mt-3 space-y-2.5">
                        {ctx.events.slice(0, 5).map((ev: any) => (
                          <li key={ev.id} className="text-xs border-l-2 border-[#166534] pl-2.5">
                            <p className="font-semibold text-[#1F2937]">{ev.title}</p>
                            <p className="text-[11px] text-[#64748B]">
                              {new Date(ev.start_at).toLocaleString('vi-VN')}
                              {ev.location ? ` • ${ev.location}` : ''}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Recent grades from SenExam */}
                  <div className="rounded-xl border border-[#E2E8E4] bg-white p-4">
                    <div className="flex items-center justify-between border-b border-[#E2E8E4] pb-2">
                      <h2 className="text-sm font-bold text-[#14532D] flex items-center gap-1.5">
                        <Award className="h-4 w-4" /> Kết quả gần đây
                      </h2>
                      <Link href="/portal/grades" className="text-[11px] font-semibold text-[#166534] hover:underline">
                        Xem tất cả
                      </Link>
                    </div>
                    {ctx.recentGrades.length === 0 ? (
                      <p className="mt-3 text-xs text-[#64748B]">Chưa có bài kiểm tra SenExam nào được ghi nhận.</p>
                    ) : (
                      <ul className="mt-3 space-y-2.5">
                        {ctx.recentGrades.slice(0, 5).map((g: any) => {
                          const src = getGradeSourceLabel(g.sourceType)
                          return (
                            <li key={g.id} className="flex items-start justify-between gap-2 text-xs">
                              <div className="min-w-0">
                                <Link href={g.href} className="font-semibold text-[#1F2937] hover:text-[#166534] line-clamp-1">
                                  {g.title}
                                </Link>
                                <span className={`mt-0.5 inline-block rounded border px-1.5 py-0.5 text-[10px] ${src.className}`}>
                                  {src.label}
                                </span>
                              </div>
                              <span className="shrink-0 font-bold text-[#166534]">
                                {g.score !== null ? `${g.score}/${g.maxScore}` : 'Chưa chấm'}
                              </span>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </div>

                  {/* Recent announcements */}
                  <div className="rounded-xl border border-[#E2E8E4] bg-white p-4">
                    <div className="flex items-center justify-between border-b border-[#E2E8E4] pb-2">
                      <h2 className="text-sm font-bold text-[#14532D] flex items-center gap-1.5">
                        <Bell className="h-4 w-4" /> Thông báo mới
                      </h2>
                      <Link href="/portal/notifications" className="text-[11px] font-semibold text-[#166534] hover:underline">
                        Tất cả
                      </Link>
                    </div>
                    {ctx.announcements.length === 0 ? (
                      <p className="mt-3 text-xs text-[#64748B]">Chưa có thông báo mới.</p>
                    ) : (
                      <ul className="mt-3 space-y-2.5">
                        {ctx.announcements.slice(0, 4).map((a: any) => (
                          <li key={a.id} className="text-xs">
                            <p className="font-semibold text-[#1F2937] line-clamp-1">{a.title}</p>
                            <p className="text-[11px] text-[#64748B] line-clamp-2">{a.body}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </aside>
              </div>
            </div>
          </PortalShell>
        )
      }}
    </PortalAccessGuard>
  )
}
