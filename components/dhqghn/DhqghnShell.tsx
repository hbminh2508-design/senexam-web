'use client'

import React, { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import {
  LayoutGrid,
  BookOpen,
  CheckSquare,
  FileCheck2,
  Bookmark,
  BarChart3,
  Settings,
  Shield,
  Bell,
  Sun,
  Moon,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  LogIn,
  LogOut,
  ChevronDown,
  User,
  ArrowLeft,
  Target,
  AlertTriangle,
  Search,
} from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import { dhqghnFetch, type DhqghnActorClient } from './dhqghnClient'
import PldcLegacyImporter from './PldcLegacyImporter'
export type { DhqghnActorClient }

interface NavItem {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  matchPrefix?: string
}

const PRIMARY_NAV: NavItem[] = [
  { label: 'Tổng quan', href: '/dhqghn-dashboard', icon: LayoutGrid },
  { label: 'Lý thuyết', href: '/dhqghn-dashboard/theory', icon: BookOpen, matchPrefix: '/dhqghn-dashboard/theory' },
  { label: 'Câu hỏi ôn tập', href: '/dhqghn-dashboard/exercise', icon: CheckSquare, matchPrefix: '/dhqghn-dashboard/exercise' },
  { label: 'Đề kiểm tra', href: '/dhqghn-dashboard/test', icon: FileCheck2, matchPrefix: '/dhqghn-dashboard/test' },
]

const SECONDARY_NAV: NavItem[] = [
  { label: 'Tổng ôn trước kỳ thi', href: '/dhqghn-dashboard/readiness', icon: Target, matchPrefix: '/dhqghn-dashboard/readiness' },
  { label: 'Sổ tay lỗi sai', href: '/dhqghn-dashboard/mistakes', icon: AlertTriangle, matchPrefix: '/dhqghn-dashboard/mistakes' },
  { label: 'Tìm kiếm kiến thức', href: '/dhqghn-dashboard/search', icon: Search, matchPrefix: '/dhqghn-dashboard/search' },
  { label: 'Tài liệu đã lưu', href: '/dhqghn-dashboard/bookmarks', icon: Bookmark, matchPrefix: '/dhqghn-dashboard/bookmarks' },
  { label: 'Tiến độ học tập', href: '/dhqghn-dashboard/progress', icon: BarChart3, matchPrefix: '/dhqghn-dashboard/progress' },
]

export default function DhqghnShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [actor, setActor] = useState<DhqghnActorClient | null>(null)
  const [portalNotice, setPortalNotice] = useState('')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [isDark, setIsDark] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [fontScale, setFontScale] = useState<'sm' | 'base' | 'lg' | 'xl'>('base')

  const loadSessionAndPrefs = useCallback(async () => {
    try {
      const res = await dhqghnFetch('/api/dhqghn/overview')
      const data = await res.json().catch(() => ({}))
      if (data.success) {
        setActor(data.actor || null)
        if (data.settings?.portal_notice?.text) {
          setPortalNotice(data.settings.portal_notice.text)
        }
      }
    } catch {
      // Ignore network hiccup
    }
  }, [])

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('sen_dhqghn_theme')
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      const dark = savedTheme ? savedTheme === 'dark' : prefersDark
      setIsDark(dark)
      document.documentElement.classList.toggle('dark', dark)

      const savedCollapse = localStorage.getItem('sen_dhqghn_sidebar_collapsed')
      if (savedCollapse === '1') setSidebarCollapsed(true)

      const savedFont = localStorage.getItem('sen_dhqghn_font_scale') as any
      if (['sm', 'base', 'lg', 'xl'].includes(savedFont)) setFontScale(savedFont)
    } catch {}

    loadSessionAndPrefs()

    const { data: authListener } = supabase.auth.onAuthStateChange((ev) => {
      if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT' || ev === 'TOKEN_REFRESHED') {
        loadSessionAndPrefs()
      }
    })
    return () => {
      authListener?.subscription?.unsubscribe()
    }
  }, [loadSessionAndPrefs])

  useEffect(() => {
    setMobileDrawerOpen(false)
    setUserMenuOpen(false)
    setNotifOpen(false)
  }, [pathname])

  const toggleTheme = () => {
    const next = !isDark
    setIsDark(next)
    try {
      localStorage.setItem('sen_dhqghn_theme', next ? 'dark' : 'light')
      document.documentElement.classList.toggle('dark', next)
    } catch {}
  }

  const toggleCollapse = () => {
    const next = !sidebarCollapsed
    setSidebarCollapsed(next)
    try {
      localStorage.setItem('sen_dhqghn_sidebar_collapsed', next ? '1' : '0')
    } catch {}
  }

  const handleFontChange = (size: 'sm' | 'base' | 'lg' | 'xl') => {
    setFontScale(size)
    try {
      localStorage.setItem('sen_dhqghn_font_scale', size)
      window.dispatchEvent(new CustomEvent('dhqghn-font-scale', { detail: size }))
    } catch {}
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setActor(null)
    window.location.reload()
  }

  const isStaff = actor && ['editor', 'admin', 'super_admin'].includes(actor.role)

  const isItemActive = (item: NavItem) => {
    if (item.href === '/dhqghn-dashboard') {
      return pathname === '/dhqghn-dashboard'
    }
    return Boolean(item.matchPrefix && pathname?.startsWith(item.matchPrefix))
  }

  const renderSidebarNav = (compact: boolean) => (
    <nav aria-label="Điều hướng chính" className="flex flex-col gap-1 px-2.5 py-3">
      <div className="space-y-1">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon
          const active = isItemActive(item)
          return (
            <Link
              key={item.href}
              href={item.href}
              title={compact ? item.label : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
              } ${compact ? 'justify-center px-2' : ''}`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-600 dark:text-blue-400' : ''}`} />
              {!compact && <span className="truncate">{item.label}</span>}
            </Link>
          )
        })}
      </div>

      <div className="my-2.5 border-t border-slate-200 dark:border-slate-800" />

      <div className="space-y-1">
        {SECONDARY_NAV.map((item) => {
          const Icon = item.icon
          const active = isItemActive(item)
          return (
            <Link
              key={item.href}
              href={item.href}
              title={compact ? item.label : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
              } ${compact ? 'justify-center px-2' : ''}`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-600 dark:text-blue-400' : ''}`} />
              {!compact && <span className="truncate">{item.label}</span>}
            </Link>
          )
        })}

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          title={compact ? 'Cài đặt' : undefined}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white transition-colors ${
            compact ? 'justify-center px-2' : ''
          }`}
        >
          <Settings className="h-4 w-4 shrink-0" />
          {!compact && <span className="truncate">Cài đặt</span>}
        </button>
      </div>

      <div className="my-2.5 border-t border-slate-200 dark:border-slate-800" />
      <Link
        href="/dashboard"
        title={compact ? 'Về Dashboard SenExam' : undefined}
        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white transition-colors ${
          compact ? 'justify-center px-2' : ''
        }`}
      >
        <ArrowLeft className="h-4 w-4 shrink-0" />
        {!compact && <span className="truncate">Về Dashboard SenExam</span>}
      </Link>

      {isStaff && (
        <>
          <div className="my-2.5 border-t border-slate-200 dark:border-slate-800" />
          <Link
            href="/dhqghn-dashboard/admin"
            title={compact ? 'Quản trị nội dung' : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
              pathname?.startsWith('/dhqghn-dashboard/admin')
                ? 'bg-blue-600 text-white'
                : 'text-blue-700 bg-blue-50/70 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-900/50'
            } ${compact ? 'justify-center px-2' : ''}`}
          >
            <Shield className="h-4 w-4 shrink-0" />
            {!compact && <span className="truncate">Quản trị nội dung</span>}
          </Link>
        </>
      )}
    </nav>
  )

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* HEADER ĐỒNG BỘ */}
      <header className="sticky top-0 z-40 h-16 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 sm:px-5">
        <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Mobile / Tablet Drawer Toggle */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Mở menu điều hướng"
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Desktop Collapse Toggle */}
            <button
              type="button"
              onClick={toggleCollapse}
              aria-label={sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
              className="hidden lg:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>

            <Link href="/dhqghn-dashboard" className="flex items-center gap-2.5 min-w-0">
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-blue-200 dark:border-blue-800 bg-white p-0.5">
                <Image src="/logo.png" alt="SenExam Logo" fill sizes="36px" className="object-contain" />
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
                  TÀI LIỆU ĐHQGHN
                </div>
                <div className="text-[11px] font-medium text-blue-600 dark:text-blue-400 truncate">
                  Powered by SenExam
                </div>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Dashboard SenExam</span>
            </Link>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Thông báo hệ thống"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <Bell className="h-4 w-4" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-lg z-50">
                  <div className="text-xs font-bold text-slate-900 dark:text-white mb-1.5">
                    Thông báo học tập
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {portalNotice ||
                      'Cổng tài liệu học tập ĐHQGHN đang hoạt động trên nền tảng SenExam. Các học phần mới sẽ được cập nhật liên tục bởi ban biên tập.'}
                  </p>
                </div>
              )}
            </div>

            {/* Account Avatar & Menu */}
            {actor ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  {actor.avatarUrl ? (
                    <img
                      src={actor.avatarUrl}
                      alt={actor.fullName}
                      className="h-6 w-6 rounded-full object-cover"
                    />
                  ) : (
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                      {actor.fullName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden sm:inline max-w-[120px] truncate text-slate-800 dark:text-slate-100">
                    {actor.fullName}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>

                {userMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 shadow-lg z-50 space-y-1"
                  >
                    <div className="px-2.5 py-2 border-b border-slate-100 dark:border-slate-800">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {actor.fullName}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{actor.email}</div>
                      <span className="mt-1 inline-block rounded bg-blue-50 dark:bg-blue-950 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-blue-700 dark:text-blue-300">
                        Vai trò: {actor.role}
                      </span>
                    </div>
                    <Link
                      href="/dhqghn-dashboard/progress"
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                      <span>Tiến độ học tập</span>
                    </Link>
                    <Link
                      href="/dhqghn-dashboard/bookmarks"
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      <span>Tài liệu đã lưu</span>
                    </Link>
                    <Link
                      href="/dashboard"
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Về Dashboard SenExam</span>
                    </Link>

                    {isStaff && (
                      <Link
                        href="/dhqghn-dashboard/admin"
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/60"
                      >
                        <Shield className="h-3.5 w-3.5" />
                        <span>Trang quản trị</span>
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/new-idp?returnUrl=/dhqghn-dashboard"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 text-xs font-semibold text-white transition-colors"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Đăng nhập</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* BODY + SIDEBAR */}
      <div className="mx-auto flex w-full max-w-[1600px] flex-1">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden lg:flex flex-col shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-[width] duration-200 ${
            sidebarCollapsed ? 'w-16' : 'w-60'
          }`}
        >
          <div className="flex-1 overflow-y-auto">{renderSidebarNav(sidebarCollapsed)}</div>
          {!sidebarCollapsed && (
            <div className="border-t border-slate-200 dark:border-slate-800 p-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 mb-1">
                <User className="h-3.5 w-3.5 text-blue-600" />
                <span>SenExam Ecosystem</span>
              </div>
              Cổng học liệu sinh viên độc lập, không phải hệ thống vận hành chính thức của ĐHQGHN.
            </div>
          )}
        </aside>

        {/* Mobile / iPad Drawer */}
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
              onClick={() => setMobileDrawerOpen(false)}
            />
            <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-xl">
              <div className="flex h-16 items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4">
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  TÀI LIỆU ĐHQGHN
                </span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Đóng menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">{renderSidebarNav(false)}</div>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0 flex flex-col">
          <div className="flex-1 p-4 sm:p-6 lg:p-8">
            <PldcLegacyImporter actor={actor} />
            {children}
          </div>
          <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 px-4 py-3 text-center text-[11px] text-slate-500 dark:text-slate-400">
            Tài liệu ĐHQGHN • Powered by SenExam. Đây là cổng học liệu do sinh viên phát triển, không đại diện hay thay thế hệ thống chính thức của ĐHQGHN.
          </footer>
        </main>
      </div>

      {/* Settings Modal */}
      {settingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Cài đặt hiển thị
              </h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Chế độ giao diện
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => isDark && toggleTheme()}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                    !isDark
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Sun className="h-4 w-4" />
                  <span>Light Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => !isDark && toggleTheme()}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                    isDark
                      ? 'border-blue-500 bg-blue-950/60 text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Moon className="h-4 w-4" />
                  <span>Dark Mode</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Cỡ chữ đọc tài liệu
              </label>
              <div className="grid grid-cols-4 gap-2">
                {(['sm', 'base', 'lg', 'xl'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => handleFontChange(sz)}
                    className={`rounded-lg border px-2 py-2 text-xs font-semibold uppercase ${
                      fontScale === sz
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
