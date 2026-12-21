'use client'

import Link from 'next/link'
import React, { useState } from 'react'
import { Calendar as CalendarIcon, MapPin } from 'lucide-react'
import PortalAccessGuard from '@/components/portal/PortalAccessGuard'
import PortalShell from '@/components/portal/PortalShell'

const EVENT_TYPE_LABEL: Record<string, string> = {
  class: 'Lịch học',
  exam: 'Lịch thi',
  assignment: 'Hạn bài tập',
  quiz: 'Bài kiểm tra',
  fepn: 'Sự kiện FEPN',
  other: 'Khác',
}

export default function PortalCalendarPage() {
  const [view, setView] = useState<'month' | 'week' | 'day'>('month')
  const [typeFilter, setTypeFilter] = useState('')

  return (
    <PortalAccessGuard>
      {(ctx) => {
        const events = ctx.events.filter((e: any) => !typeFilter || e.event_type === typeFilter)
        return (
          <PortalShell actor={ctx.actor} utilities={ctx.utilities} unreadCount={ctx.announcements.length}>
            <div className="space-y-4">
              <div className="rounded-xl border border-[#E2E8E4] bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-[#14532D]">Lịch học và lịch thi</h1>
                  <p className="text-xs text-[#64748B]">Tổng hợp lịch học, lịch thi, hạn nộp bài tập và sự kiện FEPN.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-[#E2E8E4] overflow-hidden text-xs font-medium">
                    {(['day', 'week', 'month'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setView(mode)}
                        className={`px-3 py-1.5 ${view === mode ? 'bg-[#166534] text-white' : 'bg-white text-[#64748B] hover:bg-[#F4F7F5]'}`}
                      >
                        {mode === 'day' ? 'Ngày' : mode === 'week' ? 'Tuần' : 'Tháng'}
                      </button>
                    ))}
                  </div>
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="rounded-lg border border-[#E2E8E4] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="">Tất cả loại sự kiện</option>
                    {Object.entries(EVENT_TYPE_LABEL).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                  <Link
                    href="/fepn-schedule"
                    className="rounded-lg border border-[#166534] px-3 py-1.5 text-xs font-semibold text-[#166534] hover:bg-[#DCFCE7]"
                  >
                    Mở TKB FEPN
                  </Link>
                </div>
              </div>

              {events.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E2E8E4] bg-white p-10 text-center">
                  <CalendarIcon className="mx-auto h-8 w-8 text-[#64748B]" />
                  <p className="mt-2 text-sm font-semibold text-[#1F2937]">Chưa có sự kiện nào trong lịch</p>
                  <p className="mt-1 text-xs text-[#64748B]">Bạn vẫn có thể xem thời khóa biểu cá nhân tại tiện ích Thời khóa biểu FEPN.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {events.map((ev: any) => (
                    <div key={ev.id} className="rounded-xl border border-[#E2E8E4] bg-white p-4 border-l-4 border-l-[#166534]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#14532D]">
                          {EVENT_TYPE_LABEL[ev.event_type] || 'Sự kiện'}
                        </span>
                        <span className="text-[11px] text-[#64748B]">
                          {new Date(ev.start_at).toLocaleDateString('vi-VN')}
                        </span>
                      </div>
                      <h3 className="mt-2 text-sm font-bold text-[#1F2937]">{ev.title}</h3>
                      <p className="mt-1 text-xs text-[#64748B]">
                        {new Date(ev.start_at).toLocaleString('vi-VN')}
                      </p>
                      {ev.location && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-[#64748B]">
                          <MapPin className="h-3.5 w-3.5" /> {ev.location}
                        </p>
                      )}
                      {ev.link_url && (
                        <Link href={ev.link_url} className="mt-2 inline-block text-xs font-semibold text-[#166534] hover:underline">
                          Mở chi tiết →
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </PortalShell>
        )
      }}
    </PortalAccessGuard>
  )
}
