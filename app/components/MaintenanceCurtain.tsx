'use client'

import React, { useEffect, useState } from 'react'
import { Wrench, Clock, Sparkles } from 'lucide-react'

// 21:00:00 (9h00 tối) ngày 02/12/2026 theo múi giờ Việt Nam (UTC+7)
export const MAINTENANCE_END_ISO = '2026-12-02T21:00:00+07:00'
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
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    Math.max(0, MAINTENANCE_END_MS - Date.now())
  )

  const isMaintenanceActive = remainingMs > 0

  useEffect(() => {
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
  }, [])

  useEffect(() => {
    if (!isMaintenanceActive) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isMaintenanceActive])

  if (!isMaintenanceActive) return null

  const { hours, minutes, seconds } = formatCountdownParts(remainingMs)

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
            <span className="font-bold text-sky-300">21:00 (9h00 tối) hôm nay, 02/12/2026</span>.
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
      </div>
    </div>
  )
}
