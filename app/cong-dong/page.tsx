'use client'

import React, { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import {
  Shirt,
  ArrowRight,
  Users,
  CheckCircle2,
  Clock,
  RefreshCw,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import CommunityHeader, { CommunityAccountSummary } from '@/components/cong-dong/CommunityHeader'

interface CommunityModuleItem {
  key: string
  name: string
  shortDesc: string
  route: string
  myRoute: string
  iconName: string
  activeCount: number
}

export default function CommunityHomePage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modules, setModules] = useState<CommunityModuleItem[]>([])
  const [account, setAccount] = useState<CommunityAccountSummary | null>(null)
  const [mobileAccountOpen, setMobileAccountOpen] = useState(false)

  const loadOverview = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const { data: sessionData } = await supabase.auth.getSession()
      const token = sessionData?.session?.access_token
      const headers: Record<string, string> = {}
      if (token) headers['Authorization'] = `Bearer ${token}`

      const res = await fetch('/api/cong-dong/overview', { headers })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Không thể tải dữ liệu cộng đồng')
      }
      setModules(data.modules || [])
      setAccount(data.account || null)
    } catch (err: any) {
      setError(err?.message || 'Lỗi kết nối máy chủ')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadOverview()
  }, [loadOverview])

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <CommunityHeader
        account={account}
        title="CỘNG ĐỒNG"
        subtitle="Không gian kết nối & hỗ trợ sinh viên FEP&N"
      />

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Mobile Collapsible Account Card */}
        {account && (
          <div className="mb-5 lg:hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => setMobileAccountOpen((v) => !v)}
              className="flex w-full min-h-[52px] items-center justify-between px-4 py-3 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-sm font-bold text-white overflow-hidden">
                  {account.avatarUrl ? (
                    <img src={account.avatarUrl} alt={account.fullName} className="h-full w-full object-cover" />
                  ) : (
                    account.fullName.slice(0, 1).toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{account.fullName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {account.className || 'Chưa cập nhật lớp'}
                  </p>
                </div>
              </div>
              {mobileAccountOpen ? (
                <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
              )}
            </button>

            {mobileAccountOpen && (
              <div className="border-t border-slate-100 dark:border-slate-800 px-4 py-3 space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5">
                    <p className="text-slate-500 dark:text-slate-400">Đang hoạt động</p>
                    <p className="mt-0.5 text-base font-black text-sky-600 dark:text-sky-400">{account.activeCount}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5">
                    <p className="text-slate-500 dark:text-slate-400">Đã đổi thành công</p>
                    <p className="mt-0.5 text-base font-black text-emerald-600 dark:text-emerald-400">{account.completedCount}</p>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <Link
                    href="/cong-dong/trao-doi-size-ao/cua-toi"
                    className="flex min-h-[44px] items-center justify-between rounded-xl bg-sky-50 dark:bg-sky-950/40 px-3 py-2 font-bold text-sky-700 dark:text-sky-300"
                  >
                    <span>Nguyện vọng của tôi</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Nội dung chính: Dashboard các Module cộng đồng */}
          <section className="lg:col-span-8 space-y-5">
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                <Users className="h-4 w-4" />
                <span>Cổng thông tin Cộng đồng FEP&N</span>
              </div>
              <h2 className="mt-2 text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                Kết nối & Hỗ trợ Sinh viên
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Lựa chọn tiện ích cộng đồng bạn cần bên dưới. Mọi thông tin cá nhân chỉ được chia sẻ an toàn với thành viên đã đăng nhập.
              </p>
            </div>

            {error && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 p-4 text-sm text-rose-700 dark:text-rose-300">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="h-5 w-5 shrink-0" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={loadOverview}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 transition"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Thử lại
                </button>
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="h-52 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {modules.map((mod) => (
                  <article
                    key={mod.key}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:shadow-md hover:border-sky-300 dark:hover:border-sky-700 transition"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                          <Shirt className="h-6 w-6" />
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                          <Clock className="h-3 w-3" />
                          {mod.activeCount} nguyện vọng đang mở
                        </span>
                      </div>

                      <h3 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
                        {mod.name}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {mod.shortDesc}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                      <Link
                        href={mod.route}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition"
                      >
                        <span>Truy cập ngay</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Desktop Sidebar: Khu vực tài khoản bên phải */}
          <aside className="hidden lg:block lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Tài khoản của bạn
              </h3>

              {account ? (
                <div className="mt-4 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-600 text-base font-black text-white overflow-hidden">
                      {account.avatarUrl ? (
                        <img src={account.avatarUrl} alt={account.fullName} className="h-full w-full object-cover" />
                      ) : (
                        account.fullName.slice(0, 1).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                        {account.fullName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        Lớp: {account.className || 'Chưa cập nhật'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Đang hoạt động
                      </p>
                      <p className="mt-1 text-xl font-black text-sky-600 dark:text-sky-400">
                        {account.activeCount}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Đã đổi áo
                      </p>
                      <p className="mt-1 text-xl font-black text-emerald-600 dark:text-emerald-400">
                        {account.completedCount}
                      </p>
                    </div>
                  </div>

                  {account.activeWish ? (
                    <div className="rounded-xl border border-sky-200 dark:border-sky-800/60 bg-sky-50/70 dark:bg-sky-950/30 p-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-sky-700 dark:text-sky-300">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Nguyện vọng hiện tại</span>
                      </div>
                      <p className="mt-1 text-sm font-black text-slate-900 dark:text-white">
                        Size {account.activeWish.current_size} → Size {account.activeWish.desired_size}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Bạn chưa có nguyện vọng đổi áo nào đang hoạt động.
                    </p>
                  )}

                  <div className="space-y-2 pt-1">
                    <Link
                      href="/cong-dong/trao-doi-size-ao/cua-toi"
                      className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                    >
                      <span>Nguyện vọng của tôi</span>
                      <ArrowRight className="h-4 w-4 text-sky-600" />
                    </Link>
                    <Link
                      href="/cong-dong/trao-doi-size-ao/cua-toi#lich-su"
                      className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        Lịch sử trao đổi áo
                      </span>
                      <ArrowRight className="h-4 w-4 text-slate-400" />
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Đăng nhập bằng tài khoản sinh viên FEP&N để đăng nguyện vọng, ghép cặp tự động và xem thông tin liên hệ.
                  </p>
                  <Link
                    href="/new-idp?returnUrl=/cong-dong"
                    className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-sky-600 hover:bg-sky-700 px-4 py-2.5 text-xs font-bold text-white transition"
                  >
                    Đăng nhập ngay
                  </Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}
