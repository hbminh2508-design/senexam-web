'use client'

import React from 'react'
import { Bell, Pin } from 'lucide-react'
import PortalAccessGuard from '@/components/portal/PortalAccessGuard'
import PortalShell from '@/components/portal/PortalShell'

export default function PortalNotificationsPage() {
  return (
    <PortalAccessGuard>
      {(ctx) => (
        <PortalShell actor={ctx.actor} utilities={ctx.utilities} unreadCount={ctx.announcements.length}>
          <div className="space-y-4">
            <div className="rounded-xl border border-[#E2E8E4] bg-white p-4">
              <h1 className="text-xl font-bold text-[#14532D]">Hộp thư và thông báo</h1>
              <p className="text-xs text-[#64748B]">Thông báo toàn hệ thống VNU Portal và các môn học bạn đang theo dõi.</p>
            </div>

            {ctx.announcements.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E2E8E4] bg-white p-10 text-center">
                <Bell className="mx-auto h-8 w-8 text-[#64748B]" />
                <p className="mt-2 text-sm font-semibold text-[#1F2937]">Không có thông báo mới</p>
              </div>
            ) : (
              <div className="space-y-3">
                {ctx.announcements.map((a: any) => (
                  <article key={a.id} className="rounded-xl border border-[#E2E8E4] bg-white p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-[#1F2937] flex items-center gap-1.5">
                        {a.is_pinned && <Pin className="h-3.5 w-3.5 text-[#166534]" />}
                        {a.title}
                      </h2>
                      <span className="text-[11px] text-[#64748B]">
                        {new Date(a.published_at || a.created_at).toLocaleString('vi-VN')}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm text-[#64748B]">{a.body}</p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </PortalShell>
      )}
    </PortalAccessGuard>
  )
}
