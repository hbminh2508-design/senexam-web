'use client'

import Link from 'next/link'
import React from 'react'
import { ArrowRight, FolderOpen } from 'lucide-react'
import PortalAccessGuard from '@/components/portal/PortalAccessGuard'
import PortalShell from '@/components/portal/PortalShell'

const CATEGORY_LABEL: Record<string, string> = {
  academic: 'Học thuật & Tài liệu',
  community: 'Cộng đồng sinh viên',
  utility: 'Tiện ích sinh viên',
  management: 'Quản lý & Vận hành',
}

export default function PortalCommunityPage() {
  return (
    <PortalAccessGuard>
      {(ctx) => (
        <PortalShell actor={ctx.actor} utilities={ctx.utilities} unreadCount={ctx.announcements.length}>
          <div className="space-y-4">
            <div className="rounded-xl border border-[#E2E8E4] bg-white p-4">
              <h1 className="text-xl font-bold text-[#14532D] flex items-center gap-2">
                <FolderOpen className="h-5 w-5" /> Kho tài liệu & Tiện ích FEPN
              </h1>
              <p className="mt-1 text-xs text-[#64748B]">
                Toàn bộ tính năng của hệ thống FEPN cũ được giữ nguyên và tích hợp tập trung tại đây. Quản trị viên có thể bật/tắt hoặc sắp xếp trong Portal Admin.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {ctx.utilities.map((u) => (
                <Link
                  key={u.id}
                  href={u.href}
                  className="group rounded-xl border border-[#E2E8E4] bg-white p-4 hover:border-[#166534] transition-colors flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-block rounded bg-[#F4F7F5] border border-[#E2E8E4] px-2 py-0.5 text-[10px] font-semibold text-[#64748B]">
                      {CATEGORY_LABEL[u.category] || 'Tiện ích'}
                    </span>
                    <h2 className="mt-2 text-sm font-bold text-[#1F2937] group-hover:text-[#166534]">
                      {u.label}
                    </h2>
                    <p className="mt-1 text-xs text-[#64748B] leading-relaxed">
                      {u.description}
                    </p>
                  </div>
                  <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#166534]">
                    Mở tiện ích <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </PortalShell>
      )}
    </PortalAccessGuard>
  )
}
