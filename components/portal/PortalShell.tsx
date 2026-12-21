'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React, { useState } from 'react'
import {
  ArrowLeft,
  Award,
  Bell,
  BookOpen,
  Calculator,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Gift,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Menu,
  Shield,
  Sparkles,
  User,
  Users,
  Vote,
  Wallet,
  X,
} from 'lucide-react'
import type { FepnUtilityConfig } from '@/lib/portalUtils'

interface PortalShellProps {
  actor: {
    id: string
    email: string
    fullName: string
    avatarUrl: string
    portalRole: string
    isAdmin: boolean
  }
  utilities: FepnUtilityConfig[]
  unreadCount?: number
  children: React.ReactNode
}

function renderUtilityIcon(name: string, className = 'h-4 w-4') {
  switch (name) {
    case 'users':
      return <Users className={className} />
    case 'folder':
      return <FolderOpen className={className} />
    case 'calendar':
      return <Calendar className={className} />
    case 'calculator':
      return <Calculator className={className} />
    case 'book':
      return <BookOpen className={className} />
    case 'wallet':
      return <Wallet className={className} />
    case 'vote':
      return <Vote className={className} />
    case 'sparkles':
      return <Sparkles className={className} />
    case 'gift':
      return <Gift className={className} />
    case 'graduation':
      return <GraduationCap className={className} />
    case 'shield':
      return <Shield className={className} />
    default:
      return <FolderOpen className={className} />
  }
}

export default function PortalShell({
  actor,
  utilities,
  unreadCount = 0,
  children,
}: PortalShellProps) {
  const pathname = usePathname() || '/portal'
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [showUtilities, setShowUtilities] = useState(true)

  const primaryItems = [
    { label: 'Bảng điều khiển', href: '/portal', icon: LayoutDashboard, exact: true },
    { label: 'Các môn học', href: '/portal/courses', icon: BookOpen },
    { label: 'Lịch học và lịch thi', href: '/portal/calendar', icon: Calendar },
    { label: 'Thông báo', href: '/portal/notifications', icon: Bell, badge: unreadCount },
    { label: 'Kho tài liệu', href: '/portal/community', icon: FolderOpen },
    { label: 'Điểm và kết quả', href: '/portal/grades', icon: Award },
  ]

  const isActive = (href: string, exact = false) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)

  const SidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[#14532D] text-white">
      {/* 1. Logo VNU Portal */}
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-3.5">
        <Link href="/portal" className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#14532D] font-bold">
            <GraduationCap className="h-5 w-5" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="truncate text-sm font-bold leading-tight">VNU Portal</div>
              <div className="truncate text-[10px] text-[#DCFCE7]/85">Thuộc hệ sinh thái SenExam</div>
            </div>
          )}
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1 text-white/80 hover:bg-white/10"
            aria-label="Đóng menu"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="hidden lg:inline-flex rounded-md p-1 text-white/80 hover:bg-white/10"
            aria-label={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* 2. Tài khoản */}
      <div className="border-b border-white/10 px-3 py-3">
        <div className="flex items-center gap-2.5">
          {actor.avatarUrl ? (
            <img
              src={actor.avatarUrl}
              alt={actor.fullName}
              className="h-8 w-8 shrink-0 rounded-full object-cover border border-white/25"
            />
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#166534] border border-white/25">
              <User className="h-4 w-4 text-[#DCFCE7]" />
            </div>
          )}
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{actor.fullName}</p>
              <p className="truncate text-[11px] text-[#DCFCE7]/75">{actor.email}</p>
            </div>
          )}
        </div>
      </div>

      {/* 3-8. Main navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
        {primaryItems.map((item) => {
          const Icon = item.icon
          const active = isActive(item.href, item.exact)
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => isMobile && setMobileOpen(false)}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                active
                  ? 'bg-white text-[#14532D]'
                  : 'text-[#DCFCE7]/90 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {(!collapsed || isMobile) && (
                <>
                  <span className="truncate flex-1">{item.label}</span>
                  {item.badge ? (
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? 'bg-[#166534] text-white' : 'bg-[#DCFCE7] text-[#14532D]'}`}>
                      {item.badge}
                    </span>
                  ) : null}
                </>
              )}
            </Link>
          )
        })}

        {/* 9. Tiện ích FEPN */}
        <div className="pt-3 mt-3 border-t border-white/10">
          {(!collapsed || isMobile) && (
            <button
              type="button"
              onClick={() => setShowUtilities((v) => !v)}
              className="flex w-full items-center justify-between px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#DCFCE7]/70 hover:text-white"
            >
              <span>Tiện ích FEPN</span>
              <span>{showUtilities ? '−' : '+'}</span>
            </button>
          )}
          {(showUtilities || (collapsed && !isMobile)) && (
            <div className="space-y-0.5">
              {utilities.map((u) => (
                <Link
                  key={u.id}
                  href={u.href}
                  onClick={() => isMobile && setMobileOpen(false)}
                  title={collapsed && !isMobile ? u.label : u.description}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#DCFCE7]/85 hover:bg-white/10 hover:text-white transition-colors"
                >
                  {renderUtilityIcon(u.icon, 'h-4 w-4 shrink-0')}
                  {(!collapsed || isMobile) && <span className="truncate">{u.label}</span>}
                </Link>
              ))}
            </div>
          )}
        </div>

        {actor.isAdmin && (
          <div className="pt-2 border-t border-white/10">
            <Link
              href="/portal-admin"
              onClick={() => isMobile && setMobileOpen(false)}
              title={collapsed && !isMobile ? 'Quản trị VNU Portal' : undefined}
              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                pathname.startsWith('/portal-admin')
                  ? 'bg-[#DCFCE7] text-[#14532D]'
                  : 'text-[#DCFCE7] hover:bg-white/10'
              }`}
            >
              <Shield className="h-4 w-4 shrink-0" />
              {(!collapsed || isMobile) && <span className="truncate">Quản trị Portal</span>}
            </Link>
          </div>
        )}
      </nav>

      {/* 10. Trợ giúp (?) & 11. Quay lại SenExam */}
      <div className="border-t border-white/10 p-2 space-y-1">
        <button
          type="button"
          onClick={() => setShowHelp(true)}
          title={collapsed && !isMobile ? 'Trợ giúp' : undefined}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#DCFCE7]/90 hover:bg-white/10 hover:text-white transition-colors"
        >
          <HelpCircle className="h-4 w-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Trợ giúp</span>}
        </button>
        <Link
          href="/dashboard"
          title={collapsed && !isMobile ? 'Quay lại SenExam' : undefined}
          className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-white bg-[#166534] hover:bg-[#15803D] transition-colors"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Quay lại SenExam</span>}
        </Link>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-[#1F2937] flex">
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 border-r border-[#E2E8E4] sticky top-0 h-screen ${
          collapsed ? 'w-[68px]' : 'w-[252px]'
        }`}
      >
        {SidebarContent(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-[272px] max-w-[85vw] h-full shadow-xl">{SidebarContent(true)}</div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E2E8E4] bg-white px-4 py-2.5 lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg border border-[#E2E8E4] p-1.5 text-[#1F2937] hover:bg-[#F4F7F5]"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-bold text-[#14532D]">VNU Portal</span>
                <span className="hidden sm:inline-block rounded border border-[#E2E8E4] bg-[#F4F7F5] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
                  Powered by SenExam
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-[#64748B] truncate">
                Đây là website do sinh viên tạo ra, không đại diện cho bất kỳ cá nhân hay tập thể nào của ĐHQGHN hay Trường ĐH Công nghệ.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/portal/notifications"
              className="relative rounded-lg border border-[#E2E8E4] p-2 text-[#1F2937] hover:bg-[#F4F7F5]"
              aria-label="Thông báo"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
            <Link
              href="/dashboard"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8E4] px-3 py-1.5 text-xs font-semibold text-[#166534] hover:bg-[#DCFCE7]/50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              SenExam
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Help modal */}
      {showHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#E2E8E4] bg-white p-5 shadow-lg">
            <div className="flex items-center justify-between border-b border-[#E2E8E4] pb-3">
              <h2 className="text-base font-bold text-[#14532D]">Trợ giúp VNU Portal</h2>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                className="rounded p-1 text-[#64748B] hover:bg-[#F4F7F5]"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2.5 text-sm text-[#1F2937]">
              <p>
                <strong>VNU Portal</strong> là không gian quản lý học tập (LMS) tích hợp trực tiếp với tài khoản và hệ thống khảo thí <strong>SenExam</strong>.
              </p>
              <ul className="list-disc pl-5 space-y-1 text-xs text-[#64748B]">
                <li>Chỉ tài khoản email <code>@vnu.edu.vn</code> đã xác thực (hoặc quản trị viên được phân quyền) mới truy cập được.</li>
                <li>Mọi bài kiểm tra và kết quả luyện tập đều gắn nhãn nguồn rõ ràng và không phải điểm chính thức của nhà trường.</li>
                <li>Tất cả các tiện ích FEPN cũ được giữ nguyên tại mục <strong>Tiện ích FEPN</strong> ở thanh điều hướng bên trái.</li>
              </ul>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                className="rounded-lg bg-[#166534] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#14532D]"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
