'use client'

import Link from 'next/link'
import React from 'react'
import { Award } from 'lucide-react'
import PortalAccessGuard from '@/components/portal/PortalAccessGuard'
import PortalShell from '@/components/portal/PortalShell'
import { getGradeSourceLabel } from '@/lib/portalUtils'

export default function PortalGradesPage() {
  return (
    <PortalAccessGuard>
      {(ctx) => (
        <PortalShell actor={ctx.actor} utilities={ctx.utilities} unreadCount={ctx.announcements.length}>
          <div className="space-y-4">
            <div className="rounded-xl border border-[#E2E8E4] bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h1 className="text-xl font-bold text-[#14532D]">Điểm và kết quả học tập</h1>
                <p className="text-xs text-[#64748B]">
                  Đồng bộ trực tiếp từ lịch sử làm bài của tài khoản bạn trên SenExam.
                </p>
              </div>
              <Link
                href="/fepn-gpa"
                className="inline-flex rounded-lg border border-[#166534] px-3 py-1.5 text-xs font-semibold text-[#166534] hover:bg-[#DCFCE7]"
              >
                Mở công cụ tính GPA/CPA
              </Link>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
              Lưu ý: Kết quả luyện tập và kiểm tra từ SenExam không phải điểm chính thức của ĐHQGHN. Các bài chưa chấm không bị tính là 0 điểm.
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#E2E8E4] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8E4] bg-[#F4F7F5] text-xs uppercase text-[#64748B]">
                  <tr>
                    <th className="px-4 py-3">Bài kiểm tra</th>
                    <th className="px-4 py-3">Nguồn điểm</th>
                    <th className="px-4 py-3">Ngày nộp</th>
                    <th className="px-4 py-3">Điểm</th>
                    <th className="px-4 py-3 text-right">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8E4]">
                  {ctx.recentGrades.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#64748B]">
                        <Award className="mx-auto mb-2 h-6 w-6" />
                        Chưa có kết quả bài kiểm tra SenExam nào.
                      </td>
                    </tr>
                  ) : (
                    ctx.recentGrades.map((g: any) => {
                      const src = getGradeSourceLabel(g.sourceType)
                      return (
                        <tr key={g.id} className="hover:bg-[#F4F7F5]/60">
                          <td className="px-4 py-3 font-semibold text-[#1F2937]">{g.title}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-block rounded border px-2 py-0.5 text-[11px] font-medium ${src.className}`}>
                              {src.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-[#64748B]">
                            {g.submittedAt ? new Date(g.submittedAt).toLocaleString('vi-VN') : '—'}
                          </td>
                          <td className="px-4 py-3 font-bold text-[#166534]">
                            {g.score !== null ? `${g.score}/${g.maxScore}` : 'Chưa chấm'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Link href={g.href} className="text-xs font-semibold text-[#166534] hover:underline">
                              Xem lại
                            </Link>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </PortalShell>
      )}
    </PortalAccessGuard>
  )
}
