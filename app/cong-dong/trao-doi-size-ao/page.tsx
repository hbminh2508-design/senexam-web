'use client'

import React, { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Shirt,
  Plus,
  Filter,
  ArrowRight,
  Clock,
  Sparkles,
  Phone,
  Copy,
  Check,
  X,
  RefreshCw,
  AlertTriangle,
  SlidersHorizontal,
  UserCheck,
  ShieldAlert,
} from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import CommunityHeader, { CommunityAccountSummary } from '@/components/cong-dong/CommunityHeader'
import {
  SHIRT_SIZES,
  PublicShirtExchange,
  ShirtExchangeContact,
  validateShirtExchangeInput,
} from '@/lib/shirtExchange'

function formatRelativeTime(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'Vừa xong'
  if (mins < 60) return `${mins} phút trước`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} giờ trước`
  return new Date(iso).toLocaleDateString('vi-VN')
}

export default function ShirtExchangePage() {
  const router = useRouter()

  const [account, setAccount] = useState<CommunityAccountSummary | null>(null)
  const [items, setItems] = useState<PublicShirtExchange[]>([])
  const [sizeCounts, setSizeCounts] = useState<Record<string, number>>({})
  const [myActiveExchange, setMyActiveExchange] = useState<PublicShirtExchange | null>(null)
  const [hasPostedBefore, setHasPostedBefore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Filters & Pagination
  const [currentSizeFilter, setCurrentSizeFilter] = useState<string>('')
  const [desiredSizeFilter, setDesiredSizeFilter] = useState<string>('')
  const [onlyMatch, setOnlyMatch] = useState(false)
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest')
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)

  // Post Modal State
  const [showPostModal, setShowPostModal] = useState(false)
  const [formFullName, setFormFullName] = useState('')
  const [formClassName, setFormClassName] = useState('')
  const [formPhone, setFormPhone] = useState('')
  const [formCurrentSize, setFormCurrentSize] = useState('S')
  const [formDesiredSize, setFormDesiredSize] = useState('M')
  const [formNote, setFormNote] = useState('')
  const [formConsent, setFormConsent] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [submittingPost, setSubmittingPost] = useState(false)

  // Contact Popup State
  const [contactModalData, setContactModalData] = useState<ShirtExchangeContact | null>(null)
  const [contactLoadingId, setContactLoadingId] = useState<string | null>(null)
  const [copiedPhone, setCopiedPhone] = useState(false)

  const showToastMsg = (type: 'success' | 'error', text: string) => {
    setToast({ type, text })
    setTimeout(() => setToast(null), 4000)
  }

  const getToken = async () => {
    const { data } = await supabase.auth.getSession()
    if (data?.session?.access_token) return data.session.access_token
    const { data: refreshed } = await supabase.auth.refreshSession()
    return refreshed?.session?.access_token || null
  }

  const getLoginUrl = () => {
    const returnUrl = encodeURIComponent('/cong-dong/trao-doi-size-ao')
    if (typeof window !== 'undefined') {
      const host = window.location.hostname
      if (host.startsWith('tsv.fepn.') || host.startsWith('fepn.')) {
        return `/fepn-login?returnUrl=${returnUrl}`
      }
    }
    return `/new-idp?returnUrl=${returnUrl}`
  }

  const loadAccountAndFeed = useCallback(
    async (targetPage = 1, append = false) => {
      try {
        if (append) setLoadingMore(true)
        else setLoading(true)
        setError(null)

        const token = await getToken()
        const headers: Record<string, string> = {}
        if (token) headers['Authorization'] = `Bearer ${token}`

        if (!append) {
          const ovRes = await fetch('/api/cong-dong/overview', { headers })
          const ovData = await ovRes.json().catch(() => ({}))
          if (ovData.success) {
            setAccount(ovData.account || null)
            if (ovData.account) {
              setFormFullName((prev) => prev || ovData.account.fullName || '')
              setFormClassName((prev) => prev || ovData.account.className || '')
            }
          }
        }

        const params = new URLSearchParams()
        if (currentSizeFilter) params.set('currentSize', currentSizeFilter)
        if (desiredSizeFilter) params.set('desiredSize', desiredSizeFilter)
        if (onlyMatch) params.set('onlyMatch', '1')
        params.set('sort', sortOrder)
        params.set('page', String(targetPage))
        params.set('limit', '18')

        const res = await fetch(`/api/cong-dong/trao-doi-size-ao?${params.toString()}`, { headers })
        const data = await res.json().catch(() => ({}))
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Không thể tải danh sách trao đổi size áo')
        }

        setSizeCounts(data.sizeCounts || {})
        setMyActiveExchange(data.myActiveExchange || null)
        setHasPostedBefore(Boolean(data.hasPostedBefore || data.myActiveExchange))
        setHasMore(Boolean(data.hasMore))
        setPage(targetPage)
        setItems((prev) => (append ? [...prev, ...(data.items || [])] : data.items || []))
      } catch (err: any) {
        setError(err?.message || 'Lỗi tải dữ liệu')
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [currentSizeFilter, desiredSizeFilter, onlyMatch, sortOrder]
  )

  useEffect(() => {
    loadAccountAndFeed(1, false)
  }, [loadAccountAndFeed])

  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'SIGNED_OUT') {
        loadAccountAndFeed(1, false)
      }
    })
    return () => {
      authListener?.subscription?.unsubscribe()
    }
  }, [loadAccountAndFeed])

  // Supabase Realtime: chỉ lắng nghe thay đổi bảng công khai community_shirt_exchanges (KHÔNG chứa thông tin liên hệ)
  useEffect(() => {
    const channel = supabase
      .channel('community-shirt-exchanges-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'community_shirt_exchanges' },
        () => {
          loadAccountAndFeed(1, false)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [loadAccountAndFeed])

  const handleOpenPostModal = async () => {
    const { data } = await supabase.auth.getSession()
    const session = data?.session
    const token = session?.access_token || (await getToken())

    if (!account && !token) {
      router.push(getLoginUrl())
      return
    }
    if (myActiveExchange || hasPostedBefore) {
      router.push('/cong-dong/trao-doi-size-ao/cua-toi')
      return
    }
    const meta = (session?.user?.user_metadata || {}) as Record<string, any>
    setFormFullName((prev) => account?.fullName || prev || meta.full_name || '')
    setFormClassName((prev) => account?.className || prev || meta.class_name || '')
    setFormError(null)
    setShowPostModal(true)
  }

  const handleSubmitPost = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submittingPost) return

    const check = validateShirtExchangeInput({
      fullName: formFullName,
      className: formClassName,
      phoneNumber: formPhone,
      currentSize: formCurrentSize,
      desiredSize: formDesiredSize,
      note: formNote,
      consentConfirmed: formConsent,
    })

    if (!check.valid || !check.data) {
      setFormError(check.error || 'Dữ liệu chưa hợp lệ')
      return
    }

    setSubmittingPost(true)
    setFormError(null)
    try {
      const token = await getToken()
      if (!token) {
        router.push(getLoginUrl())
        return
      }
      const res = await fetch('/api/cong-dong/trao-doi-size-ao', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...check.data,
          consentConfirmed: formConsent,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        setFormError(data.error || 'Không thể đăng nguyện vọng')
        return
      }

      setShowPostModal(false)
      showToastMsg(
        'success',
        data.matchedCount > 0
          ? `Đăng thành công! Tìm thấy ${data.matchedCount} người phù hợp đổi áo với bạn.`
          : 'Đăng nguyện vọng đổi áo thành công!'
      )
      router.push('/cong-dong/trao-doi-size-ao/cua-toi')
    } catch (err: any) {
      setFormError(err?.message || 'Lỗi kết nối máy chủ')
    } finally {
      setSubmittingPost(false)
    }
  }

  const handleViewContact = async (exchangeId: string) => {
    const token = await getToken()
    if (!account && !token) {
      showToastMsg('error', 'Vui lòng đăng nhập để xem thông tin liên hệ.')
      router.push(getLoginUrl())
      return
    }
    setContactLoadingId(exchangeId)
    setCopiedPhone(false)
    try {
      const res = await fetch(`/api/cong-dong/trao-doi-size-ao/${exchangeId}/contact`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        showToastMsg('error', data.error || 'Không thể tải thông tin liên hệ')
        return
      }
      setContactModalData(data.contact)
    } catch {
      showToastMsg('error', 'Lỗi kết nối khi tải thông tin liên hệ')
    } finally {
      setContactLoadingId(null)
    }
  }

  const handleCopyPhone = async (phone: string) => {
    try {
      await navigator.clipboard.writeText(phone)
      setCopiedPhone(true)
      setTimeout(() => setCopiedPhone(false), 2000)
    } catch {}
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-12">
      <CommunityHeader
        account={account}
        title="TRAO ĐỔI SIZE ÁO"
        subtitle="Cộng đồng FEP&N • Tự động ghép cặp phù hợp"
      />

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 right-4 z-50 rounded-2xl px-4 py-3 text-xs font-bold shadow-xl border ${
            toast.type === 'success'
              ? 'bg-emerald-600 text-white border-emerald-500'
              : 'bg-rose-600 text-white border-rose-500'
          }`}
        >
          {toast.text}
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-sky-600 dark:text-sky-400">
              <Link href="/cong-dong" className="hover:underline">
                Cộng đồng
              </Link>
              <span>/</span>
              <span>Trao đổi size áo</span>
            </div>
            <h2 className="mt-1 text-xl font-black text-slate-900 dark:text-white">
              Bảng ghép cặp & Nguyện vọng đổi size áo
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Chọn size áo bạn muốn tìm hoặc đăng nguyện vọng để hệ thống tự động tìm người phù hợp ngược chiều.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {myActiveExchange && (
              <Link
                href="/cong-dong/trao-doi-size-ao/cua-toi"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 px-4 py-2 text-xs font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-100 transition"
              >
                <UserCheck className="h-4 w-4" />
                <span>Nguyện vọng của tôi ({myActiveExchange.current_size} → {myActiveExchange.desired_size})</span>
              </Link>
            )}
            <button
              type="button"
              onClick={handleOpenPostModal}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition"
            >
              <Plus className="h-4 w-4" />
              <span>{(myActiveExchange || hasPostedBefore) ? 'Quản lý nguyện vọng' : 'Đăng nguyện vọng đổi áo'}</span>
            </button>
          </div>
        </div>

        {/* Lưới phân loại size áo */}
        <section aria-label="Phân loại theo size áo đang có" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Chọn size áo đang có (Người đăng đang sở hữu)
            </h3>
            {currentSizeFilter && (
              <button
                type="button"
                onClick={() => setCurrentSizeFilter('')}
                className="text-xs font-bold text-sky-600 hover:underline"
              >
                Xem tất cả size
              </button>
            )}
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2.5">
            {SHIRT_SIZES.map((size) => {
              const selected = currentSizeFilter === size
              const count = sizeCounts[size] || 0
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => setCurrentSizeFilter(selected ? '' : size)}
                  className={`flex min-h-[64px] flex-col items-center justify-center rounded-2xl border p-2.5 transition ${
                    selected
                      ? 'border-sky-600 bg-sky-600 text-white shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-sky-400'
                  }`}
                >
                  <span className="text-sm font-black">{size}</span>
                  <span
                    className={`mt-0.5 text-[11px] font-semibold ${
                      selected ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {count} áo
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Bộ lọc Desktop + Nút mở Drawer trên Mobile */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between md:hidden">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              Bộ lọc tìm kiếm
            </span>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-bold"
            >
              <SlidersHorizontal className="h-4 w-4 text-sky-600" />
              <span>Lọc & Sắp xếp</span>
            </button>
          </div>

          <div className="hidden md:flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-400" />
              <select
                aria-label="Lọc size áo đang có"
                value={currentSizeFilter}
                onChange={(e) => setCurrentSizeFilter(e.target.value)}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold"
              >
                <option value="">Size đang có: Tất cả</option>
                {SHIRT_SIZES.map((s) => (
                  <option key={s} value={s}>
                    Đang có: {s}
                  </option>
                ))}
              </select>
            </div>

            <select
              aria-label="Lọc size áo muốn đổi"
              value={desiredSizeFilter}
              onChange={(e) => setDesiredSizeFilter(e.target.value)}
              className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold"
            >
              <option value="">Size muốn đổi: Tất cả</option>
              {SHIRT_SIZES.map((s) => (
                <option key={s} value={s}>
                  Muốn đổi: {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Sắp xếp"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold"
            >
              <option value="newest">Mới nhất</option>
              <option value="oldest">Cũ nhất</option>
            </select>

            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-bold select-none">
              <input
                type="checkbox"
                checked={onlyMatch}
                onChange={(e) => setOnlyMatch(e.target.checked)}
                className="h-4 w-4 rounded accent-sky-600"
              />
              <span>Chỉ hiện nguyện vọng phù hợp với tôi</span>
            </label>
          </div>
        </section>

        {/* Danh sách bài đăng */}
        {error && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 p-4 text-sm text-rose-700 dark:text-rose-300">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => loadAccountAndFeed(1, false)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Thử lại
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-48 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center">
            <Shirt className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-3 text-base font-extrabold text-slate-800 dark:text-slate-100">
              Chưa có nguyện vọng phù hợp
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Hãy đăng nguyện vọng đổi áo của bạn để hệ thống tự động thông báo ngay khi có bạn học đăng nhu cầu ngược lại!
            </p>
            <button
              type="button"
              onClick={handleOpenPostModal}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 px-5 py-2.5 text-xs font-bold text-white"
            >
              <Plus className="h-4 w-4" />
              Đăng nguyện vọng ngay
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((item) => {
                const isMine = account?.id === item.user_id
                return (
                  <article
                    key={item.id}
                    className={`flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition ${
                      item.isMatch
                        ? 'border-sky-500 bg-sky-50/40 dark:bg-sky-950/20 ring-1 ring-sky-500/30'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-sm font-black text-slate-900 dark:text-white">
                          <span>{item.current_size}</span>
                          <ArrowRight className="h-4 w-4 text-sky-600" />
                          <span>{item.desired_size}</span>
                        </div>

                        {item.isMatch ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white">
                            <Sparkles className="h-3 w-3" />
                            Phù hợp với bạn
                          </span>
                        ) : isMine ? (
                          <span className="rounded-full bg-slate-200 dark:bg-slate-700 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                            Của bạn
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <p>
                          Áo đang có: <strong className="text-slate-900 dark:text-white">{item.current_size}</strong>
                        </p>
                        <p>
                          Muốn đổi sang: <strong className="text-slate-900 dark:text-white">{item.desired_size}</strong>
                        </p>
                        <p className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{formatRelativeTime(item.created_at)} • Đang tìm người đổi</span>
                        </p>
                      </div>

                      {item.note && (
                        <p className="mt-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                          “{item.note}”
                        </p>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                      {isMine ? (
                        <Link
                          href="/cong-dong/trao-doi-size-ao/cua-toi"
                          className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                        >
                          Quản lý bài của tôi
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled={contactLoadingId === item.id}
                          onClick={() => handleViewContact(item.id)}
                          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 px-4 py-2 text-xs font-bold text-white transition"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span>{contactLoadingId === item.id ? 'Đang tải...' : 'Xem thông tin liên hệ'}</span>
                        </button>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>

            {hasMore && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => loadAccountAndFeed(page + 1, true)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-2.5 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                >
                  {loadingMore ? 'Đang tải thêm...' : 'Xem thêm nguyện vọng'}
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* Mobile Filter Bottom Drawer */}
      {mobileFilterOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileFilterOpen(false)
          }}
          className="fixed inset-0 z-50 flex items-end bg-slate-950/60 backdrop-blur-xs md:hidden"
        >
          <div className="w-full rounded-t-3xl bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold">Bộ lọc tìm kiếm</h4>
              <button type="button" onClick={() => setMobileFilterOpen(false)} className="p-2">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Size áo đang có</label>
                <select
                  value={currentSizeFilter}
                  onChange={(e) => setCurrentSizeFilter(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3"
                >
                  <option value="">Tất cả</option>
                  {SHIRT_SIZES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Size áo muốn đổi</label>
                <select
                  value={desiredSizeFilter}
                  onChange={(e) => setDesiredSizeFilter(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3"
                >
                  <option value="">Tất cả</option>
                  {SHIRT_SIZES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Sắp xếp</label>
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3"
                >
                  <option value="newest">Mới nhất</option>
                  <option value="oldest">Cũ nhất</option>
                </select>
              </div>
              <label className="flex min-h-[44px] items-center gap-2.5 font-bold">
                <input
                  type="checkbox"
                  checked={onlyMatch}
                  onChange={(e) => setOnlyMatch(e.target.checked)}
                  className="h-4 w-4 accent-sky-600"
                />
                <span>Chỉ hiển thị nguyện vọng phù hợp với tôi</span>
              </label>
            </div>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="w-full min-h-[44px] rounded-xl bg-sky-600 text-white text-xs font-bold"
            >
              Áp dụng bộ lọc
            </button>
          </div>
        </div>
      )}

      {/* Modal / Bottom Sheet: Đăng nguyện vọng đổi áo */}
      {showPostModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submittingPost) setShowPostModal(false)
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs sm:p-4"
        >
          <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-black">Đăng nguyện vọng đổi áo</h3>
              <button
                type="button"
                onClick={() => setShowPostModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitPost} className="mt-4 space-y-3.5 text-xs">
              {formError && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-3 text-rose-700 dark:text-rose-300 font-semibold">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Họ và tên *</label>
                  <input
                    type="text"
                    required
                    value={formFullName}
                    onChange={(e) => setFormFullName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Lớp *</label>
                  <input
                    type="text"
                    required
                    value={formClassName}
                    onChange={(e) => setFormClassName(e.target.value)}
                    placeholder="QH-2025-I/CQ-..."
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Số điện thoại liên hệ (Việt Nam) *</label>
                <input
                  type="tel"
                  required
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  placeholder="0912345678 hoặc +84912345678"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Size áo đang có *</label>
                  <select
                    value={formCurrentSize}
                    onChange={(e) => setFormCurrentSize(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 font-bold"
                  >
                    {SHIRT_SIZES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Size áo muốn đổi *</label>
                  <select
                    value={formDesiredSize}
                    onChange={(e) => setFormDesiredSize(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 font-bold"
                  >
                    {SHIRT_SIZES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Ghi chú (không bắt buộc)</label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={formNote}
                  onChange={(e) => setFormNote(e.target.value)}
                  placeholder="Ví dụ: Áo mới chưa mặc, có thể hẹn gặp tại tòa E3..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3"
                />
              </div>

              <label className="flex items-start gap-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formConsent}
                  onChange={(e) => setFormConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-sky-600 shrink-0"
                />
                <span className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                  Tôi xác nhận đồng ý chia sẻ họ tên, lớp và số điện thoại liên hệ của bài đăng này cho các thành viên đã đăng nhập nhằm mục đích trao đổi áo.
                </span>
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={submittingPost}
                  onClick={() => setShowPostModal(false)}
                  className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 font-bold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submittingPost}
                  className="min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 px-5 font-bold text-white"
                >
                  {submittingPost ? 'Đang đăng...' : 'Đăng nguyện vọng'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Popup / Bottom Sheet: Thông tin liên hệ */}
      {contactModalData && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setContactModalData(null)
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs sm:p-4"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-black">Thông tin liên hệ đổi áo</h3>
              <button
                type="button"
                onClick={() => setContactModalData(null)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Họ và tên</span>
                <span className="font-bold">{contactModalData.full_name}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Lớp</span>
                <span className="font-bold">{contactModalData.class_name}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Số điện thoại</span>
                <span className="font-black text-sky-600 dark:text-sky-400">{contactModalData.phone_number}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Nhu cầu đổi</span>
                <span className="font-bold">
                  Đang có {contactModalData.current_size} → Muốn {contactModalData.desired_size}
                </span>
              </div>
              {contactModalData.note && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 text-slate-600 dark:text-slate-300">
                  <span className="block font-bold mb-0.5">Ghi chú:</span>
                  <span>{contactModalData.note}</span>
                </div>
              )}
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3 text-[11px] text-amber-800 dark:text-amber-300">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>Thông tin liên hệ chỉ được sử dụng cho mục đích trao đổi áo.</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <a
                href={`tel:${contactModalData.phone_number}`}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-xs font-bold text-white"
              >
                <Phone className="h-4 w-4" />
                <span>Gọi điện</span>
              </a>
              <button
                type="button"
                onClick={() => handleCopyPhone(contactModalData.phone_number)}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {copiedPhone ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                <span>{copiedPhone ? 'Đã sao chép' : 'Sao chép SĐT'}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setContactModalData(null)}
              className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
