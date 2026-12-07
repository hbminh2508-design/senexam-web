'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ShieldAlert, LayoutDashboard, Layers, BookOpen, CheckSquare, FileCheck2, Users, Settings, Scale, Grid3X3 } from 'lucide-react'
import { dhqghnFetch, type DhqghnActorClient } from './dhqghnClient'
import { hasMinRole, type VnuRole } from '@/lib/dhqghnUtils'

const ADMIN_TABS = [
  { label: 'Tổng quan', href: '/dhqghn-dashboard/admin', icon: LayoutDashboard },
  { label: 'Học phần', href: '/dhqghn-dashboard/admin/subjects', icon: Layers },
  { label: 'Lý thuyết', href: '/dhqghn-dashboard/admin/theory', icon: BookOpen },
  { label: 'Câu hỏi', href: '/dhqghn-dashboard/admin/exercise', icon: CheckSquare },
  { label: 'Đề kiểm tra', href: '/dhqghn-dashboard/admin/test', icon: FileCheck2 },
  { label: 'Văn bản pháp luật', href: '/dhqghn-dashboard/admin/legal-documents', icon: Scale },
  { label: 'Ma trận bao phủ', href: '/dhqghn-dashboard/admin/coverage', icon: Grid3X3 },
  { label: 'Phân quyền', href: '/dhqghn-dashboard/admin/users', icon: Users, minRole: 'super_admin' as VnuRole },
  { label: 'Cài đặt', href: '/dhqghn-dashboard/admin/settings', icon: Settings, minRole: 'super_admin' as VnuRole },
]

export default function DhqghnAdminGuard({
  minRole = 'editor',
  children,
}: {
  minRole?: VnuRole
  children: (actor: DhqghnActorClient) => React.ReactNode
}) {
  const pathname = usePathname()
  const [actor, setActor] = useState<DhqghnActorClient | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dhqghnFetch('/api/dhqghn/overview')
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setActor(d.actor || null)
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl h-48 animate-pulse rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
    )
  }

  if (!actor || !hasMinRole(actor.role, minRole)) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-8 text-center space-y-3">
        <ShieldAlert className="mx-auto h-10 w-10 text-rose-600" />
        <h2 className="text-base font-bold text-rose-900 dark:text-rose-200">
          Không có quyền truy cập khu vực quản trị
        </h2>
        <p className="text-xs text-rose-700 dark:text-rose-300">
          Khu vực này yêu cầu tài khoản có vai trò tối thiểu là <strong>{minRole}</strong>. Mọi thao tác quản trị đều được xác thực trực tiếp tại backend.
        </p>
        <div className="pt-2 flex justify-center gap-2">
          <Link
            href="/dhqghn-dashboard"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            Về Dashboard
          </Link>
          {!actor && (
            <Link
              href={`/new-idp?returnUrl=${encodeURIComponent(pathname || '/dhqghn-dashboard/admin')}`}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Đăng nhập
            </Link>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {ADMIN_TABS.filter((t) => !t.minRole || hasMinRole(actor.role, t.minRole)).map((tab) => {
          const Icon = tab.icon
          const active = pathname === tab.href
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-blue-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </Link>
          )
        })}
      </div>

      {children(actor)}
    </div>
  )
}
