'use client'

import React, { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Phone,
  Sparkles,
  Trash2,
  X,
  Bell,
  Copy,
  Check,
  EyeOff,
  History,
} from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import CommunityHeader, { CommunityAccountSummary } from '@/components/cong-dong/CommunityHeader'
import {
  SHIRT_SIZES,
  PublicShirtExchange,
  ShirtExchangeContact,
  validateShirtExchangeInput,
} from '@/lib/shirtExchange'

export default function MyShirtExchangesPage() {
  const router = useRouter()
  const [account, setAccount] = useState<CommunityAccountSummary | null>(null)
  const [activeExchange, setActiveExchange] = useState<PublicShirtExchange | null>(null)
  const [myContact, setMyContact] = useState<any>(null)
  const [matches, setMatches] = useState<PublicShirtExchange[]>([])
  const [history, setHistory] = useState<PublicShirtExchange[]>([])
  const [notifications, setNotifications] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Modals
  const [showCompleteConfirm, setShowCompleteConfirm] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Edit form
  const [editFullName, setEditFullName] = useState('')
  const [editClassName, setEditClassName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editCurrentSize, setEditCurrentSize] = useState('S')
  const [editDesiredSize, setEditDesiredSize] = useState('M')
  const [editNote, setEditNote] = useState('')
  const [editError, setEditError] = useState<string | null>(null)

  // Partner contact modal
  const [partnerContact, setPartnerContact] = useState<ShirtExchangeContact | null>(null)
  const [copiedPhone, setCopiedPhone] = useState(false)

  const showToastMsg = (type: 'success' | 'error', text: string) => {
    setToast({ type, text })
    setTimeout(() => setToast(null), 4000)
  }

  const getToken = async () => {
    const { data } = await supabase.auth.getSession()
    return data?.session?.access_token || null
  }

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const token = await getToken()
      if (!token) {
        router.replace('/new-idp?returnUrl=/cong-dong/trao-doi-size-ao/cua-toi')
        return
      }
      const headers = { Authorization: `Bearer ${token}` }
      const [ovRes, myRes] = await Promise.all([
        fetch('/api/cong-dong/overview', { headers }),
        fetch('/api/cong-dong/trao-doi-size-ao/cua-toi', { headers }),
      ])
      const ovData = await ovRes.json().catch(() => ({}))
      const myData = await myRes.json().catch(() => ({}))

      if (ovData.success) setAccount(ovData.account)
      if (myData.success) {
        setActiveExchange(myData.activeExchange || null)
        setMyContact(myData.myContact || null)
        setMatches(myData.matches || [])
        setHistory(myData.history || [])
        setNotifications(myData.notifications || [])
      }
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    loadData()
  }, [loadData])

  const openEditModal = () => {
    if (!activeExchange) return
    setEditFullName(myContact?.full_name || account?.fullName || '')
    setEditClassName(myContact?.class_name || account?.className || '')
    setEditPhone(myContact?.phone_number || '')
    setEditCurrentSize(activeExchange.current_size)
    setEditDesiredSize(activeExchange.desired_size)
    setEditNote(activeExchange.note || '')
    setEditError(null)
    setShowEditModal(true)
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeExchange || submitting) return
    const check = validateShirtExchangeInput({
      fullName: editFullName,
      className: editClassName,
      phoneNumber: editPhone,
      currentSize: editCurrentSize,
      desiredSize: editDesiredSize,
      note: editNote,
      consentConfirmed: true,
    })
    if (!check.valid || !check.data) {
      setEditError(check.error || 'Dữ liệu không hợp lệ')
      return
    }
    setSubmitting(true)
    try {
      const token = await getToken()
      const res = await fetch(`/api/cong-dong/trao-doi-size-ao/${activeExchange.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'update', ...check.data }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        setEditError(data.error || 'Không thể cập nhật')
        return
      }
      setShowEditModal(false)
      showToastMsg('success', 'Đã cập nhật nguyện vọng đổi áo!')
      loadData()
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmComplete = async () => {
    if (!activeExchange || submitting) return
    setSubmitting(true)
    try {
      const token = await getToken()
      const res = await fetch(`/api/cong-dong/trao-doi-size-ao/${activeExchange.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'complete' }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.success) {
        setShowCompleteConfirm(false)
        showToastMsg('success', 'Chúc mừng bạn đã trao đổi áo thành công!')
        loadData()
      } else {
        showToastMsg('error', data.error || 'Không thể xác nhận hoàn thành')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancelWish = async () => {
    if (!activeExchange || submitting) return
    if (!confirm('Bạn có chắc chắn muốn hủy nguyện vọng đổi áo này?')) return
    setSubmitting(true)
    try {
      const token = await getToken()
      const res = await fetch(`/api/cong-dong/trao-doi-size-ao/${activeExchange.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'cancel' }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.success) {
        showToastMsg('success', 'Đã hủy nguyện vọng đổi áo.')
        loadData()
      } else {
        showToastMsg('error', data.error || 'Không thể hủy nguyện vọng')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleViewMatchContact = async (exchangeId: string) => {
    const token = await getToken()
    const res = await fetch(`/api/cong-dong/trao-doi-size-ao/${exchangeId}/contact`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok && data.success) {
      setCopiedPhone(false)
      setPartnerContact(data.contact)
    } else {
      showToastMsg('error', data.error || 'Không thể lấy thông tin liên hệ')
    }
  }

  const handleMarkNotificationsRead = async () => {
    const token = await getToken()
    if (!token) return
    await fetch('/api/cong-dong/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({}),
    })
    loadData()
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-12">
      <CommunityHeader account={account} title="NGUYỆN VỌNG CỦA TÔI" subtitle="Quản lý đổi size áo cá nhân" />

      {toast && (
        <div
          className={`fixed bottom-4 right-4 z-50 rounded-2xl px-4 py-3 text-xs font-bold shadow-xl ${
            toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
          }`}
        >
          {toast.text}
        </div>
      )}

      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/cong-dong/trao-doi-size-ao"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold"
          >
            <ArrowLeft className="h-4 w-4 text-sky-600" />
            <span>Quay lại bảng trao đổi</span>
          </Link>
        </div>

        {loading ? (
          <div className="h-48 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
        ) : (
          <>
            {/* 1. Nguyện vọng hiện tại */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
              <h2 className="text-base font-black">Nguyện vọng đang hoạt động</h2>
              {activeExchange ? (
                <div className="mt-4 space-y-4">
                  {activeExchange.is_hidden && (
                    <div className="flex items-center gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3 text-xs text-amber-800 dark:text-amber-300 font-semibold">
                      <EyeOff className="h-4 w-4 shrink-0" />
                      <span>Bài đăng này hiện đang bị quản trị viên ẩn khỏi danh sách công khai.</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-2 text-lg font-black text-sky-700 dark:text-sky-300">
                        <span>Đang có: {activeExchange.current_size}</span>
                        <ArrowRight className="h-5 w-5" />
                        <span>Muốn đổi: {activeExchange.desired_size}</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Liên hệ: {myContact?.full_name} • {myContact?.class_name} • {myContact?.phone_number}
                      </p>
                      {activeExchange.note && (
                        <p className="text-xs text-slate-500">Ghi chú: “{activeExchange.note}”</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={openEditModal}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold"
                      >
                        <Edit3 className="h-4 w-4 text-sky-600" />
                        <span>Chỉnh sửa</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelWish}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2 text-xs font-bold text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                        <span>Hủy nguyện vọng</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCompleteConfirm(true)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Xác nhận đã đổi áo</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-3 text-xs text-slate-500 space-y-3">
                  <p>Bạn chưa có nguyện vọng đổi áo nào đang hoạt động.</p>
                  <Link
                    href="/cong-dong/trao-doi-size-ao"
                    className="inline-flex min-h-[44px] items-center rounded-xl bg-sky-600 px-4 py-2 font-bold text-white"
                  >
                    Đăng nguyện vọng mới
                  </Link>
                </div>
              )}
            </section>

            {/* 2. Người có thể đổi áo với bạn (Smart Matching) */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-sky-600" />
                <h2 className="text-base font-black">Người có thể đổi áo với bạn</h2>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Danh sách những bạn có nhu cầu ngược chiều hoàn toàn với nguyện vọng hiện tại của bạn.
              </p>

              {matches.length === 0 ? (
                <p className="mt-4 text-xs text-slate-500">
                  Hiện chưa có cặp phù hợp hoàn toàn. Hệ thống sẽ gửi thông báo ngay khi có người đăng phù hợp.
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {matches.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-sky-200 dark:border-sky-800 bg-sky-50/40 dark:bg-sky-950/20 p-4"
                    >
                      <div className="text-xs space-y-1">
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          Phù hợp với bạn
                        </span>
                        <p className="font-black text-sm">
                          {m.current_size} → {m.desired_size}
                        </p>
                        {m.note && <p className="text-slate-500 line-clamp-1">“{m.note}”</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleViewMatchContact(m.id)}
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 px-3.5 py-2 text-xs font-bold text-white"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        <span>Liên hệ</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 3. Thông báo ghép cặp */}
            {notifications.length > 0 && (
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-sky-600" />
                    <h2 className="text-base font-black">Thông báo ghép nguyện vọng</h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleMarkNotificationsRead}
                    className="text-xs font-bold text-sky-600 hover:underline"
                  >
                    Đánh dấu đã đọc tất cả
                  </button>
                </div>
                <div className="mt-3 space-y-2">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-xl p-3 text-xs border ${
                        n.is_read
                          ? 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-600'
                          : 'bg-sky-50 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800 font-semibold'
                      }`}
                    >
                      <p className="font-bold">{n.title}</p>
                      <p className="mt-0.5">{n.message}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 4. Lịch sử trao đổi */}
            <section
              id="lich-su"
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-slate-500" />
                <h2 className="text-base font-black">Lịch sử trao đổi áo</h2>
              </div>
              {history.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">Chưa có lịch sử hoàn thành hoặc đã hủy.</p>
              ) : (
                <div className="mt-3 space-y-2">
                  {history.map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs"
                    >
                      <div>
                        <span className="font-black">
                          Size {h.current_size} → Size {h.desired_size}
                        </span>
                        <p className="text-slate-500 mt-0.5">
                          {h.completed_at
                            ? `Hoàn thành: ${new Date(h.completed_at).toLocaleString('vi-VN')}`
                            : `Cập nhật: ${new Date(h.updated_at).toLocaleString('vi-VN')}`}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          h.status === 'completed'
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-600'
                        }`}
                      >
                        {h.status === 'completed' ? 'Đã đổi áo' : 'Đã hủy'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Popup xác nhận đã đổi áo */}
      {showCompleteConfirm && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-black">Xác nhận đã đổi áo</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Bạn đã hoàn thành việc trao đổi áo? Sau khi xác nhận, nguyện vọng này sẽ không còn xuất hiện trong danh sách trao đổi.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowCompleteConfirm(false)}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-bold"
              >
                Quay lại
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmComplete}
                className="min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 text-xs font-bold text-white"
              >
                {submitting ? 'Đang xử lý...' : 'Xác nhận hoàn thành'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Chỉnh sửa nguyện vọng */}
      {showEditModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 sm:p-4">
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black">Chỉnh sửa nguyện vọng</h3>
              <button type="button" onClick={() => setShowEditModal(false)} className="p-2">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              {editError && <p className="text-rose-600 font-semibold">{editError}</p>}
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  placeholder="Họ và tên"
                  className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3"
                />
                <input
                  value={editClassName}
                  onChange={(e) => setEditClassName(e.target.value)}
                  placeholder="Lớp"
                  className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3"
                />
              </div>
              <input
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="Số điện thoại"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={editCurrentSize}
                  onChange={(e) => setEditCurrentSize(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 font-bold"
                >
                  {SHIRT_SIZES.map((s) => (
                    <option key={s} value={s}>Đang có: {s}</option>
                  ))}
                </select>
                <select
                  value={editDesiredSize}
                  onChange={(e) => setEditDesiredSize(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 font-bold"
                >
                  {SHIRT_SIZES.map((s) => (
                    <option key={s} value={s}>Muốn: {s}</option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                placeholder="Ghi chú"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowEditModal(false)} className="min-h-[44px] px-4 rounded-xl border border-slate-200 font-bold">
                  Hủy
                </button>
                <button type="submit" disabled={submitting} className="min-h-[44px] px-5 rounded-xl bg-sky-600 text-white font-bold">
                  {submitting ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Popup Liên hệ đối tác */}
      {partnerContact && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 sm:p-4">
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black">Liên hệ người đổi áo</h3>
              <button type="button" onClick={() => setPartnerContact(null)} className="p-2">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p><strong>Họ tên:</strong> {partnerContact.full_name}</p>
            <p><strong>Lớp:</strong> {partnerContact.class_name}</p>
            <p><strong>SĐT:</strong> {partnerContact.phone_number}</p>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <a
                href={`tel:${partnerContact.phone_number}`}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-600 text-white font-bold"
              >
                <Phone className="h-4 w-4" /> Gọi điện
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(partnerContact.phone_number)
                  setCopiedPhone(true)
                }}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 font-bold"
              >
                {copiedPhone ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                {copiedPhone ? 'Đã chép' : 'Sao chép SĐT'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
