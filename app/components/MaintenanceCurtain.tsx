'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Wrench, Clock, Sparkles, Eye, ShieldCheck } from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'

// Đã kết thúc thời gian bảo trì (22:00 ngày 02/12/2026) — tắt màn bảo trì để mở toàn hệ thống ngay lập tức
export const MAINTENANCE_ENABLED = false
export const MAINTENANCE_END_ISO = '2026-12-02T22:00:00+07:00'
export const MAINTENANCE_END_MS = new Date(MAINTENANCE_END_ISO).getTime()

export function formatCountdownParts(remainingMs: number) {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    hours: pad(hours),
    minutes: pad(minutes),
    seconds: pad(seconds),
    totalSeconds,
  }
}

export default function MaintenanceCurtain() {
  const pathname = usePathname()
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    Math.max(0, MAINTENANCE_END_MS - Date.now())
  )
  const [isAdmin, setIsAdmin] = useState(false)
  const [isPreviewing, setIsPreviewing] = useState(true)

  const isMaintenanceActive = MAINTENANCE_ENABLED && remainingMs > 0
  const isAuthRoute = Boolean(
    pathname === '/login' ||
    pathname?.startsWith('/new-login') ||
    pathname?.startsWith('/auth/')
  )

  useEffect(() => {
    if (!isMaintenanceActive) return
    const update = () => {
      const next = Math.max(0, MAINTENANCE_END_MS - Date.now())
      setRemainingMs(next)
      return next
    }

    if (update() <= 0) return

    const timer = window.setInterval(() => {
      if (update() <= 0) {
        window.clearInterval(timer)
      }
    }, 1000)

    return () => window.clearInterval(timer)
  }, [isMaintenanceActive])

  useEffect(() => {
    if (!isMaintenanceActive) return
    let active = true

    const checkAdminRole = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const user = session?.user
        if (!user) {
          if (active) setIsAdmin(false)
          return
        }

        const metaRole = String(
          user.user_metadata?.role || user.app_metadata?.role || ''
        ).toLowerCase().trim()

        if (metaRole === 'admin') {
          if (active) setIsAdmin(true)
          return
        }

        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .maybeSingle()

        const profileRole = String((profile as { role?: string } | null)?.role || '')
          .toLowerCase()
          .trim()

        if (active) {
          setIsAdmin(profileRole === 'admin')
        }
      } catch {
        if (active) setIsAdmin(false)
      }
    }

    checkAdminRole()

    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      checkAdminRole()
    })

    return () => {
      active = false
      authListener?.subscription?.unsubscribe()
    }
  }, [isMaintenanceActive])

  const shouldShowCurtain =
    isMaintenanceActive && !isAuthRoute && !(isAdmin && isPreviewing)

  useEffect(() => {
    if (!shouldShowCurtain) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [shouldShowCurtain])

  if (!isMaintenanceActive || isAuthRoute) return null

  const { hours, minutes, seconds } = formatCountdownParts(remainingMs)

  if (isAdmin && isPreviewing) {
    return (
      <div className="fixed bottom-4 left-4 z-[99999] flex items-center gap-2.5 rounded-full border border-sky-400/40 bg-slate-950/90 px-3.5 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur-md">
        <ShieldCheck className="h-4 w-4 text-sky-400 shrink-0" />
        <span suppressHydrationWarning className="tabular-nums">
          Admin Preview · Bảo trì ({hours}:{minutes}:{seconds})
        </span>
        <button
          type="button"
          onClick={() => setIsPreviewing(false)}
          className="rounded-full bg-sky-600 hover:bg-sky-500 px-2.5 py-1 text-[11px] font-bold text-white transition"
        >
          Xem màn bảo trì
        </button>
      </div>
    )
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hệ thống đang bảo trì"
      className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/95 backdrop-blur-2xl px-4 py-6 text-white select-none"
    >
      {/* Ambient background glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 h-80 w-80 rounded-full bg-sky-500/20 blur-3xl" />
        <div className="absolute -bottom-32 right-1/4 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl" />
      </div>

      <div className="relative w-full max-w-lg rounded-3xl border border-white/10 bg-slate-900/90 p-6 sm:p-8 shadow-2xl text-center space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
          <Wrench className="h-3.5 w-3.5" />
          <span>Hệ thống đang bảo trì</span>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Đang nâng cấp &amp; đồng bộ hệ thống
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Hệ thống tạm ngưng để hoàn thiện cập nhật mới. Dự kiến sẽ mở lại vào lúc{' '}
            <span className="font-bold text-sky-300">22:00 (10h00 tối) hôm nay, 02/12/2026</span>.
          </p>
        </div>

        {/* Countdown */}
        <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Clock className="h-3.5 w-3.5 text-sky-400" />
            <span>Thời gian mở lại sau</span>
          </div>

          <div
            suppressHydrationWarning
            className="grid grid-cols-3 gap-2.5 sm:gap-4 max-w-xs mx-auto"
          >
            <div className="rounded-xl border border-sky-500/20 bg-sky-500/10 py-3 px-2">
              <div
                suppressHydrationWarning
                className="font-mono text-2xl sm:text-3xl font-black text-white tabular-nums"
              >
                {hours}
              </div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-300/80 mt-0.5">
                Giờ
              </div>
            </div>

            <div className="rounded-xl border border-sky-500/20 bg-sky-500/10 py-3 px-2">
              <div
                suppressHydrationWarning
                className="font-mono text-2xl sm:text-3xl font-black text-white tabular-nums"
              >
                {minutes}
              </div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-300/80 mt-0.5">
                Phút
              </div>
            </div>

            <div className="rounded-xl border border-sky-500/20 bg-sky-500/10 py-3 px-2">
              <div
                suppressHydrationWarning
                className="font-mono text-2xl sm:text-3xl font-black text-sky-300 tabular-nums"
              >
                {seconds}
              </div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-300/80 mt-0.5">
                Giây
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
          <Sparkles className="h-3.5 w-3.5 text-sky-400 shrink-0" />
          <span>Trang sẽ tự động mở khóa ngay khi đồng hồ đếm ngược kết thúc.</span>
        </div>

        <div className="pt-1">
          {isAdmin ? (
            <button
              type="button"
              onClick={() => setIsPreviewing(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-500 px-4 py-2.5 text-xs font-bold text-white shadow-lg transition"
            >
              <Eye className="h-4 w-4" />
              <span>Xem trước trang (Admin)</span>
            </button>
          ) : (
            <Link
              href="/new-login"
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400 hover:text-sky-300 transition"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Quản trị viên đăng nhập để xem trước</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
