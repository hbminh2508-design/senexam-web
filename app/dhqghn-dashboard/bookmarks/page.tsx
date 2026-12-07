'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Bookmark, Trash2, ArrowRight } from 'lucide-react'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'

export default function DhqghnBookmarksPage() {
  const [bookmarks, setBookmarks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [needLogin, setNeedLogin] = useState(false)

  useEffect(() => {
    dhqghnFetch('/api/dhqghn/me/bookmarks')
      .then(async (r) => {
        if (r.status === 401) {
          setNeedLogin(true)
          return
        }
        const d = await r.json().catch(() => ({}))
        if (d.success) setBookmarks(d.bookmarks || [])
      })
      .finally(() => setLoading(false))
  }, [])

  const removeBookmark = async (itemType: string, itemId: string) => {
    setBookmarks((prev) => prev.filter((b) => !(b.item_type === itemType && b.item_id === itemId)))
    await dhqghnFetch(`/api/dhqghn/me/bookmarks?itemType=${itemType}&itemId=${itemId}`, {
      method: 'DELETE',
    })
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Tài liệu đã lưu</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Danh sách bài lý thuyết, câu hỏi và đề thi bạn đã đánh dấu để xem lại.
        </p>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
      ) : needLogin ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
          <p className="text-sm text-slate-700 dark:text-slate-300">
            Vui lòng đăng nhập để đồng bộ tài liệu đã lưu theo tài khoản của bạn.
          </p>
          <Link
            href="/new-idp?returnUrl=/dhqghn-dashboard/bookmarks"
            className="inline-block rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Đăng nhập ngay
          </Link>
        </div>
      ) : bookmarks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
          <Bookmark className="mx-auto h-8 w-8 text-slate-400" />
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Bạn chưa lưu tài liệu nào
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {bookmarks.map((b) => (
            <div key={b.id} className="flex items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="rounded bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 font-semibold text-blue-700 dark:text-blue-300 uppercase">
                    {b.item_type}
                  </span>
                  {b.subject && <span className="text-slate-500">{b.subject.short_name}</span>}
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {b.item?.title || b.item?.stem_md || 'Nội dung đã lưu'}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href={b.href}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                >
                  Mở <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => removeBookmark(b.item_type, b.item_id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600"
                  aria-label="Xóa khỏi danh sách đã lưu"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
