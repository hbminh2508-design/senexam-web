'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Home, ShieldCheck, LogIn, LogOut, User, Bell, ChevronDown } from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'

export interface CommunityAccountSummary {
  id: string
  fullName: string
  className: string
  avatarUrl: string
  isAdmin: boolean
  activeWish?: any
  activeCount: number
  completedCount: number
  unreadNotifications: number
}

interface CommunityHeaderProps {
  account: CommunityAccountSummary | null
  title?: string
  subtitle?: string
  onRefresh?: () => void
}

export default function CommunityHeader({
  account,
  title = 'CỘNG ĐỒNG',
  subtitle = 'Sinh viên FEPN — UET VNU',
}: CommunityHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [homeHref, setHomeHref] = useState('/fepn-dashboard')

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const host = window.location.hostname
      const isSub = host.startsWith('tsv.fepn.') || host.startsWith('fepn.')
      setHomeHref(isSub ? '/' : '/fepn-dashboard')
    }
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    window.location.reload()
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl px-4 py-3 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3">
        {/* Logo + Tiêu đề CỘNG ĐỒNG */}
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/cong-dong" className="flex items-center gap-3 group min-w-0">
            <div className="relative h-10 w-10 sm:h-11 sm:w-11 shrink-0 overflow-hidden rounded-2xl border border-sky-500/20 bg-white p-0.5 shadow-sm group-hover:scale-105 transition">
              <Image src="/cong-dong-fepn-logo.png" alt="Cộng đồng FEPN Logo" fill className="object-contain" priority />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black tracking-tight text-sky-950 dark:text-sky-100 truncate">
                  {title}
                </h1>
                <span className="hidden sm:inline-flex rounded-md bg-sky-500/10 border border-sky-500/30 px-2 py-0.5 text-[10px] font-extrabold uppercase text-sky-700 dark:text-sky-300">
                  FEPN
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                {subtitle}
              </p>
            </div>
          </Link>
        </div>

        {/* Điều hướng phải */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <Link
            href={homeHref}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
          >
            <Home className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            <span className="hidden sm:inline">Trang chủ</span>
          </Link>

          {/* Nút Admin chỉ hiện cho tài khoản có quyền quản trị cộng đồng */}
          {account?.isAdmin && (
            <Link
              href="/cong-dong/admin"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 px-3 py-2 text-xs font-bold text-white shadow-sm transition"
            >
              <ShieldCheck className="h-4 w-4" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}

          {account ? (
            <div className="relative flex items-center gap-2">
              <Link
                href="/cong-dong/trao-doi-size-ao/cua-toi"
                aria-label="Thông báo ghép nguyện vọng"
                className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
              >
                <Bell className="h-4 w-4" />
                {account.unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {account.unreadNotifications > 9 ? '9+' : account.unreadNotifications}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-left hover:bg-slate-50 dark:hover:bg-slate-700 transition"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sky-600 text-xs font-bold text-white">
                  {account.avatarUrl ? (
                    <img src={account.avatarUrl} alt={account.fullName} className="h-full w-full object-cover" />
                  ) : (
                    account.fullName.slice(0, 1).toUpperCase()
                  )}
                </div>
                <span className="hidden md:inline max-w-[120px] truncate text-xs font-bold text-slate-700 dark:text-slate-200">
                  {account.fullName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-12 z-50 w-56 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 shadow-xl"
                >
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{account.fullName}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {account.className || 'Chưa cập nhật lớp'}
                    </p>
                  </div>
                  <Link
                    href="/cong-dong/trao-doi-size-ao/cua-toi"
                    onClick={() => setMenuOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <User className="h-4 w-4 text-sky-600" />
                    <span>Nguyện vọng của tôi</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/new-idp?returnUrl=/cong-dong"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition"
            >
              <LogIn className="h-4 w-4" />
              <span>Đăng nhập</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
