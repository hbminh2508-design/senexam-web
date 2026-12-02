'use client'

import React, { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Eye, EyeOff, Search, ShieldAlert, ArrowLeft, History, X } from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import CommunityHeader, { CommunityAccountSummary } from '@/components/cong-dong/CommunityHeader'
import { COMMUNITY_MODULES } from '@/lib/communityRegistry'
import { SHIRT_SIZES } from '@/lib/shirtExchange'

export default function CommunityAdminPage() {
  const [account, setAccount] = useState<CommunityAccountSummary | null>(null)
  const [selectedModule, setSelectedModule] = useState(COMMUNITY_MODULES[0].key)
  const [items, setItems] = useState<any[]>([])
  const [logs, setLogs] = useState<any[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)

  const [sizeFilter, setSizeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [searchQ, setSearchQ] = useState('')

  // Moderation Modal
  const [modTarget, setModTarget] = useState<{ id: string; action: 'hide' | 'unhide' } | null>(null)
  const [modReason, setModReason] = useState('')
  const [submittingMod, setSubmittingMod] = useState(false)

  const getToken = async () => {
    const { data } = await supabase.auth.getSession()
    return data?.session?.access_token || null
  }

  const loadAdminData = useCallback(async () => {
    setLoading(true)
    setAuthError(null)
    try {
      const token = await getToken()
      if (!token) {
        setAuthError('Bạn cần đăng nhập bằng tài khoản Quản trị viên.')
        return
      }

      const headers = { Authorization: `Bearer ${token}` }
      const ovRes = await fetch('/api/cong-dong/overview', { headers })
      const ovData = await ovRes.json().catch(() => ({}))
      if (ovData.success) setAccount(ovData.account)

      const params = new URLSearchParams({ moduleKey: selectedModule })
      if (sizeFilter) params.set('size', sizeFilter)
      if (statusFilter) params.set('status', statusFilter)
      if (searchQ.trim()) params.set('q', searchQ.trim())

      const res = await fetch(`/api/cong-dong/admin?${params.toString()}`, { headers })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        setAuthError(data.error || 'Bạn không có quyền truy cập trang quản trị cộng đồng.')
        return
      }

      setItems(data.items || [])
      setLogs(data.logs || [])
      setTotalCount(data.totalCount || 0)
    } finally {
      setLoading(false)
    }
  }, [selectedModule, sizeFilter, statusFilter, searchQ])

  useEffect(() => {
    loadAdminData()
  }, [loadAdminData])

  const handleConfirmModeration = async () => {
    if (!modTarget || submittingMod) return
    setSubmittingMod(true)
    try {
      const token = await getToken()
      const res = await fetch('/api/cong-dong/admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          moduleKey: selectedModule,
          postId: modTarget.id,
          action: modTarget.action,
          reason: modReason,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.success) {
        setModTarget(null)
        setModReason('')
        loadAdminData()
      }
    } finally {
      setSubmittingMod(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-12">
      <CommunityHeader account={account} title="QUẢN TRỊ CỘNG ĐỒNG" subtitle="Kiểm duyệt nội dung theo module" />

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/cong-dong"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold"
          >
            <ArrowLeft className="h-4 w-4 text-sky-600" />
            <span>Về trang Cộng đồng</span>
          </Link>

          <div className="flex items-center gap-2">
            {COMMUNITY_MODULES.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setSelectedModule(m.key)}
                className={`min-h-[44px] rounded-xl px-4 text-xs font-bold transition ${
                  selectedModule === m.key
                    ? 'bg-sky-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {m.name} ({totalCount})
              </button>
            ))}
          </div>
        </div>

        {authError ? (
          <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-6 text-center space-y-2">
            <ShieldAlert className="mx-auto h-8 w-8 text-rose-600" />
            <h2 className="text-base font-black text-rose-800 dark:text-rose-200">Truy cập bị từ chối</h2>
            <p className="text-xs text-rose-700 dark:text-rose-300">{authError}</p>
          </div>
        ) : (
          <>
            {/* Bộ lọc quản trị */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
              <div className="relative sm:col-span-2">
                <Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Tìm theo ID bài, size, ghi chú..."
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 text-xs"
                />
              </div>

              <select
                value={sizeFilter}
                onChange={(e) => setSizeFilter(e.target.value)}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold"
              >
                <option value="">Tất cả size</option>
                {SHIRT_SIZES.map((s) => (
                  <option key={s} value={s}>Size {s}</option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="active">Đang hoạt động</option>
                <option value="completed">Đã đổi áo</option>
                <option value="cancelled">Đã hủy</option>
              </select>
            </div>

            {/* Bảng danh sách bài đăng kiểm duyệt */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
              {loading ? (
                <div className="p-6 text-xs text-slate-500">Đang tải danh sách kiểm duyệt...</div>
              ) : items.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">Không có bài đăng nào khớp bộ lọc.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/70 text-[11px] uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Nhu cầu đổi</th>
                        <th className="px-4 py-3">Ghi chú</th>
                        <th className="px-4 py-3">Trạng thái</th>
                        <th className="px-4 py-3">Kiểm duyệt</th>
                        <th className="px-4 py-3">Thời gian</th>
                        <th className="px-4 py-3 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {items.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-3 font-black">
                            {item.current_size} → {item.desired_size}
                          </td>
                          <td className="px-4 py-3 max-w-xs truncate text-slate-600 dark:text-slate-300">
                            {item.note || '—'}
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 font-bold">
                              {item.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {item.is_hidden ? (
                              <span className="rounded-full bg-rose-500/10 text-rose-600 px-2.5 py-1 font-bold">
                                Đang ẩn
                              </span>
                            ) : (
                              <span className="rounded-full bg-emerald-500/10 text-emerald-600 px-2.5 py-1 font-bold">
                                Hiển thị
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-500">
                            {new Date(item.created_at).toLocaleString('vi-VN')}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setModTarget({ id: item.id, action: item.is_hidden ? 'unhide' : 'hide' })
                              }
                              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold text-white ${
                                item.is_hidden ? 'bg-sky-600 hover:bg-sky-700' : 'bg-rose-600 hover:bg-rose-700'
                              }`}
                            >
                              {item.is_hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                              <span>{item.is_hidden ? 'Hiện lại' : 'Ẩn bài'}</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Nhật ký kiểm duyệt */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <History className="h-4 w-4 text-slate-500" />
                <h3 className="text-sm font-black">Nhật ký ẩn/hiện bài đăng</h3>
              </div>
              {logs.length === 0 ? (
                <p className="text-xs text-slate-500">Chưa có thao tác kiểm duyệt nào.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {logs.map((log) => (
                    <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3">
                      <div>
                        <span className="font-bold uppercase">{log.action === 'hide' ? 'ẨN BÀI' : 'HIỆN LẠI'}</span>
                        <span className="mx-2 text-slate-400">•</span>
                        <span className="font-mono text-[11px]">{log.post_id}</span>
                        {log.reason && <p className="text-slate-500 mt-0.5">Lý do: {log.reason}</p>}
                      </div>
                      <span className="text-slate-400">{new Date(log.created_at).toLocaleString('vi-VN')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {/* Modal nhập lý do ẩn/hiện */}
      {modTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black">
                {modTarget.action === 'hide' ? 'Ẩn bài đăng khỏi cộng đồng' : 'Hiện lại bài đăng'}
              </h3>
              <button type="button" onClick={() => setModTarget(null)} className="p-2">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block font-bold mb-1">Lý do kiểm duyệt (không bắt buộc)</label>
              <textarea
                rows={2}
                value={modReason}
                onChange={(e) => setModReason(e.target.value)}
                placeholder="Nhập lý do ẩn/hiện bài đăng..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModTarget(null)} className="min-h-[44px] px-4 rounded-xl border border-slate-200 font-bold">
                Hủy
              </button>
              <button
                type="button"
                disabled={submittingMod}
                onClick={handleConfirmModeration}
                className="min-h-[44px] px-5 rounded-xl bg-sky-600 text-white font-bold"
              >
                {submittingMod ? 'Đang lưu...' : 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
