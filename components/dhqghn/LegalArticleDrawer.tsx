'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { X, Scale, ExternalLink, Copy, Check, AlertTriangle, Bookmark, BookOpen, CheckSquare } from 'lucide-react'
import { dhqghnFetch } from './dhqghnClient'

export default function LegalArticleDrawer({
  citeKey,
  onClose,
}: {
  citeKey: string | null
  onClose: () => void
}) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [bookmarked, setBookmarked] = useState(false)

  useEffect(() => {
    if (!citeKey) return
    setLoading(true)
    setError('')
    setCopied(false)
    dhqghnFetch(`/api/dhqghn/legal?citeKey=${encodeURIComponent(citeKey)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.success) throw new Error(d.error || 'Không tìm thấy điều luật')
        setData(d)
      })
      .catch((e: any) => setError(e?.message || 'Lỗi tải điều luật'))
      .finally(() => setLoading(false))
  }, [citeKey])

  if (!citeKey) return null

  const art = data?.article
  const doc = art?.document
  const ver = art?.version

  const handleCopy = async () => {
    if (!art) return
    const textToCopy = `${art.article_number} (${doc?.short_title || ''}) — ${art.article_title}\n${
      art.full_text || art.study_explanation || ''
    }`
    try {
      await navigator.clipboard.writeText(textToCopy)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tra cứu điều luật"
      className="fixed inset-0 z-50 flex items-end lg:items-stretch lg:justify-end bg-slate-950/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full lg:max-w-lg max-h-[85vh] lg:max-h-full lg:h-full overflow-y-auto rounded-t-2xl lg:rounded-none border-t lg:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800">
              <Scale className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                Tra cứu căn cứ pháp luật
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {art ? `${art.article_number} — ${art.article_title}` : citeKey}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ tra cứu"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading && (
          <div className="space-y-3">
            <div className="h-16 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
            <div className="h-32 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
          </div>
        )}

        {!loading && error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 p-4 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {!loading && art && (
          <div className="space-y-4 text-xs">
            {/* Document Metadata & Effective Version */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3.5 space-y-1.5">
              <div className="font-bold text-slate-900 dark:text-white">{doc?.title}</div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                <span>Số hiệu: <strong>{doc?.code}</strong></span>
                {doc?.effective_date && <span>Hiệu lực: <strong>{doc.effective_date}</strong></span>}
                {ver && <span>Phiên bản: <strong>{ver.version_label}</strong></span>}
              </div>
              {ver?.diff_warning && (
                <div className="mt-2 flex items-start gap-2 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-2.5 text-[11px] text-amber-800 dark:text-amber-200">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                  <span>{ver.diff_warning}</span>
                </div>
              )}
            </div>

            {/* Verbatim Statutory Text vs Unverified Notice */}
            <div className="rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50/50 dark:bg-sky-950/20 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold uppercase tracking-wider text-[11px] text-sky-700 dark:text-sky-300">
                  Nguyên văn điều luật
                </span>
                <span className="rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                  {art.verification_status === 'verified' ? 'Đã đối chiếu VBPL' : 'Cần đối chiếu nguồn VBPL'}
                </span>
              </div>
              {art.full_text ? (
                <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                  {art.full_text}
                </div>
              ) : (
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  Nguyên văn chi tiết chưa được nhập đầy đủ từ Cơ sở dữ liệu quốc gia về VBPL. Tuyệt đối không sử dụng nội dung suy diễn thay nguyên văn; vui lòng mở nguồn chính thức bên dưới để đối chiếu từng khoản/điểm.
                </p>
              )}
            </div>

            {/* Study Explanation (clearly separated from verbatim text) */}
            {art.study_explanation && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                <div className="font-bold uppercase tracking-wider text-[11px] text-slate-600 dark:text-slate-400">
                  Giải thích phục vụ ôn tập (Ban biên tập)
                </div>
                <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  {art.study_explanation}
                </p>
              </div>
            )}

            {/* Quick Actions */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Đã sao chép' : 'Sao chép'}</span>
              </button>

              <button
                type="button"
                onClick={() => setBookmarked((b) => !b)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-semibold ${
                  bookmarked ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
                <span>{bookmarked ? 'Đã ghi nhớ' : 'Đánh dấu điều luật'}</span>
              </button>

              {(art.official_url || doc?.official_source_url) && (
                <a
                  href={art.official_url || doc.official_source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-2 font-semibold text-white"
                >
                  <span>Mở nguồn chính thức</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            {/* Related Lessons & Practice */}
            <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2.5">
              {Array.isArray(data?.relatedLessons) && data.relatedLessons.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                    <span>Bài lý thuyết liên quan</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {data.relatedLessons.map((ls: any) => (
                      <Link
                        key={ls.id}
                        href={ls.href}
                        onClick={onClose}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium"
                      >
                        {ls.title}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href="/dhqghn-dashboard/exercise/pldc"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-950/40 px-3 py-2 font-semibold text-blue-700 dark:text-blue-300"
                >
                  <CheckSquare className="h-3.5 w-3.5" />
                  <span>Luyện tập câu hỏi điều luật ({data?.relatedQuestionCount || 0})</span>
                </Link>
                <Link
                  href="/dhqghn-dashboard/theory/pldc/legal-library"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 font-semibold"
                >
                  Mở Thư viện pháp luật
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
