'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React from 'react'
import { ChevronRight } from 'lucide-react'

interface CourseWorkspaceShellProps {
  course: {
    id: string
    code?: string
    title: string
    academic_year?: string
    color?: string
  }
  children: React.ReactNode
}

export default function CourseWorkspaceShell({ course, children }: CourseWorkspaceShellProps) {
  const pathname = usePathname() || ''
  const base = `/portal/courses/${course.id}`

  const navItems = [
    { label: 'Trang chủ', href: base, exact: true },
    { label: 'Thông báo chung', href: `${base}/announcements` },
    { label: 'Bài tập', href: `${base}/assignments` },
    { label: 'Thảo luận', href: `${base}/discussions` },
    { label: 'Điểm', href: `${base}/grades` },
    { label: 'Mọi người', href: `${base}/people` },
    { label: 'Tập tin', href: `${base}/files` },
    { label: 'Chương trình học', href: `${base}/syllabus` },
    { label: 'Các câu hỏi kiểm tra', href: `${base}/quizzes` },
    { label: 'Các học phần', href: `${base}/modules` },
  ]

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]" aria-label="Breadcrumb">
        <Link href="/portal" className="hover:text-[#166534]">VNU Portal</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/portal/courses" className="hover:text-[#166534]">Các môn học</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-semibold text-[#1F2937]">{course.title}</span>
      </nav>

      {/* Course header */}
      <div
        className="rounded-xl border border-[#E2E8E4] bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
        style={{ borderTopWidth: 4, borderTopColor: course.color || '#166534' }}
      >
        <div>
          <div className="flex items-center gap-2">
            {course.code && (
              <span className="rounded bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-bold text-[#14532D]">
                {course.code}
              </span>
            )}
            {course.academic_year && (
              <span className="text-xs text-[#64748B]">Năm học / Kỳ: {course.academic_year}</span>
            )}
          </div>
          <h1 className="mt-1 text-xl font-bold text-[#1F2937]">{course.title}</h1>
        </div>
      </div>

      {/* Course layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[200px_1fr] gap-4 items-start">
        <aside className="rounded-xl border border-[#E2E8E4] bg-white p-2 lg:sticky lg:top-[76px]">
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {navItems.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#DCFCE7] text-[#14532D] font-semibold'
                      : 'text-[#64748B] hover:bg-[#F4F7F5] hover:text-[#1F2937]'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </aside>

        <section className="min-w-0 rounded-xl border border-[#E2E8E4] bg-white p-4 lg:p-5">
          {children}
        </section>
      </div>
    </div>
  )
}
