'use client'

import Link from 'next/link'
import React, { useState } from 'react'
import { BookOpen, Search } from 'lucide-react'
import PortalAccessGuard from '@/components/portal/PortalAccessGuard'
import PortalShell from '@/components/portal/PortalShell'

export default function PortalCoursesPage() {
  const [query, setQuery] = useState('')

  return (
    <PortalAccessGuard>
      {(ctx) => {
        const list = ctx.courses.filter((c: any) => {
          const q = query.trim().toLowerCase()
          if (!q) return true
          return `${c.title} ${c.code} ${c.faculty || ''}`.toLowerCase().includes(q)
        })

        return (
          <PortalShell actor={ctx.actor} utilities={ctx.utilities} unreadCount={ctx.announcements.length}>
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-[#14532D]">Các môn học</h1>
                  <p className="text-xs text-[#64748B]">Tổng cộng {list.length} học phần khả dụng trên VNU Portal.</p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Tìm tên hoặc mã môn..."
                    className="w-full rounded-lg border border-[#E2E8E4] bg-white py-1.5 pl-9 pr-3 text-sm focus:border-[#166534] focus:outline-none"
                  />
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#E2E8E4] bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E2E8E4] bg-[#F4F7F5] text-xs uppercase text-[#64748B]">
                    <tr>
                      <th className="px-4 py-3">Mã</th>
                      <th className="px-4 py-3">Tên học phần</th>
                      <th className="px-4 py-3 hidden md:table-cell">Khoa / Đơn vị</th>
                      <th className="px-4 py-3 hidden sm:table-cell">Năm học / Kỳ</th>
                      <th className="px-4 py-3">Tiến độ</th>
                      <th className="px-4 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8E4]">
                    {list.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#64748B]">
                          <BookOpen className="mx-auto mb-2 h-6 w-6" />
                          Không tìm thấy môn học nào.
                        </td>
                      </tr>
                    ) : (
                      list.map((c: any) => (
                        <tr key={c.id} className="hover:bg-[#F4F7F5]/60">
                          <td className="px-4 py-3">
                            <span
                              className="inline-block rounded px-2 py-0.5 text-xs font-bold text-white"
                              style={{ backgroundColor: c.color || '#166534' }}
                            >
                              {c.code || 'VNU'}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-semibold text-[#1F2937]">{c.title}</td>
                          <td className="px-4 py-3 text-xs text-[#64748B] hidden md:table-cell">{c.faculty || 'ĐHQGHN'}</td>
                          <td className="px-4 py-3 text-xs text-[#64748B] hidden sm:table-cell">{c.academic_year || '—'}</td>
                          <td className="px-4 py-3 text-xs font-semibold text-[#166534]">
                            {c.progressPercent !== null ? `${c.progressPercent}%` : '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Link
                              href={`/portal/courses/${c.id}`}
                              className="inline-flex rounded-lg bg-[#DCFCE7] px-3 py-1 text-xs font-semibold text-[#14532D] hover:bg-[#166534] hover:text-white transition-colors"
                            >
                              Mở môn
                            </Link>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </PortalShell>
        )
      }}
    </PortalAccessGuard>
  )
}
