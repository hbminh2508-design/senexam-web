'use client'

import Link from 'next/link'
import React, { useEffect, useState } from 'react'
import { ArrowLeft, Loader2, ShieldAlert } from 'lucide-react'
import { portalFetch, portalGetCached, portalIsFresh } from '@/components/portal/portalClient'
import type { FepnUtilityConfig } from '@/lib/portalUtils'

const OVERVIEW_URL = '/api/portal/overview'

export interface PortalContextPayload {
  actor: {
    id: string
    email: string
    fullName: string
    avatarUrl: string
    portalRole: 'student' | 'editor' | 'admin' | 'super_admin'
    isAdmin: boolean
  }
  branding: {
    name: string
    subtitle: string
    maintenanceMode: boolean
    allowSelfEnroll: boolean
  }
  utilities: FepnUtilityConfig[]
  courses: any[]
  semesters: any[]
  announcements: any[]
  events: any[]
  recentGrades: any[]
  stats: {
    courseCount: number
    overallProgress: number | null
    upcomingEventsCount: number
    recentGradesCount: number
  }
  dataSource: 'portal' | 'legacy_fallback'
}

interface PortalAccessGuardProps {
  children: (ctx: PortalContextPayload, reload: () => void) => React.ReactNode
}

export default function PortalAccessGuard({ children }: PortalAccessGuardProps) {
  const cachedInitial = portalGetCached<PortalContextPayload>(OVERVIEW_URL)
  const [loading, setLoading] = useState(!cachedInitial)
  const [error, setError] = useState<{ status: number; message: string } | null>(null)
  const [payload, setPayload] = useState<PortalContextPayload | null>(cachedInitial)

  const load = async (force = false) => {
    const existing = portalGetCached<PortalContextPayload>(OVERVIEW_URL)
    if (!existing) setLoading(true)
    setError(null)
    if (!force && existing && portalIsFresh(OVERVIEW_URL, 30_000)) {
      setPayload(existing)
      setLoading(false)
      return
    }
    const res = await portalFetch<PortalContextPayload>(OVERVIEW_URL)
    if (!res.ok || !res.data) {
      if (!existing) {
        setError({
          status: res.status,
          message:
            res.error ||
            'VNU Portal chỉ dành cho tài khoản có email đã xác thực thuộc tên miền @vnu.edu.vn.',
        })
        setPayload(null)
      }
    } else {
      setPayload(res.data)
    }
    setLoading(false)
  }

  useEffect(() => {
    void load(false)
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F7F5] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-[#166534]">
          <Loader2 className="h-7 w-7 animate-spin" />
          <p className="text-sm font-medium text-[#1F2937]">Đang xác thực quyền truy cập VNU Portal...</p>
        </div>
      </div>
    )
  }

  if (error || !payload) {
    const isUnauth = error?.status === 401
    const isServerErr = (error?.status || 0) >= 500
    return (
      <div className="min-h-screen bg-[#F4F7F5] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-[#E2E8E4] bg-white p-6 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#DC2626]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-[#1F2937]">
            {isUnauth
              ? 'Yêu cầu đăng nhập'
              : isServerErr
              ? 'Lỗi hệ thống VNU Portal'
              : 'Không đủ điều kiện truy cập'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
            {error?.message}
          </p>
          <p className="mt-3 rounded-lg bg-[#F4F7F5] px-3 py-2 text-xs text-[#64748B]">
            Hệ thống kiểm tra chính xác tên miền email <strong className="text-[#1F2937]">@vnu.edu.vn</strong> đã được xác thực trên SenExam.
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
            {isUnauth ? (
              <Link
                href="/new-idp"
                className="inline-flex items-center justify-center rounded-lg bg-[#166534] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors"
              >
                Đăng nhập SenExam
              </Link>
            ) : null}
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8E4] bg-white px-4 py-2 text-sm font-semibold text-[#1F2937] hover:bg-[#F4F7F5] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Quay lại SenExam
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return <>{children(payload, () => { void load(true) })}</>
}
