'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { History, ArrowRight } from 'lucide-react'
import DhqghnAdminGuard from '@/components/dhqghn/DhqghnAdminGuard'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'

function AdminOverviewContent() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dhqghnFetch('/api/dhqghn/admin/overview')
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setData(d)
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="h-48 animate-pulse rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
  }

  const s = data?.stats || {}

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Bảng điều khiển quản trị ĐHQGHN
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Số liệu thống kê thời gian thực từ cơ sở dữ liệu Supabase.
          </p>
        </div>
        <Link
          href="/dhqghn-dashboard/admin/theory"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white"
        >
          <span>Soạn bài lý thuyết mới</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {[
          { label: 'Học phần', value: s.subjectsTotal || 0 },
          { label: 'Bài lý thuyết', value: s.theoryTotal || 0 },
          { label: 'Câu hỏi ôn tập', value: s.questionsTotal || 0 },
          { label: 'Đề kiểm tra', value: s.testsTotal || 0 },
          { label: 'Bản nháp / Chờ duyệt', value: s.draftCount || 0 },
          { label: 'Đã xuất bản', value: s.publishedCount || 0 },
          { label: 'Lượt làm câu hỏi', value: s.attemptsCount || 0 },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
          >
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{card.label}</div>
            <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{card.value}</div>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
          <History className="h-4 w-4 text-blue-600" />
          <span>Nhật ký thao tác quản trị gần đây</span>
        </div>
        {(data?.auditLogs || []).length === 0 ? (
          <div className="p-6 text-xs text-slate-500">Chưa có nhật ký quản trị nào.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Thời gian</th>
                  <th className="px-4 py-2.5">Người thực hiện</th>
                  <th className="px-4 py-2.5">Hành động</th>
                  <th className="px-4 py-2.5">Đối tượng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(data?.auditLogs || []).map((log: any) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap text-slate-500">
                      {new Date(log.created_at).toLocaleString('vi-VN')}
                    </td>
                    <td className="px-4 py-2.5">{log.actor_email || log.actor_id}</td>
                    <td className="px-4 py-2.5 font-semibold text-blue-600">{log.action}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px]">
                      {log.entity_type} {log.entity_id ? `(${log.entity_id.slice(0, 8)}...)` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default function DhqghnAdminPage() {
  return <DhqghnAdminGuard minRole="editor">{() => <AdminOverviewContent />}</DhqghnAdminGuard>
}
