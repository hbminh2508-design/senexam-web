'use client'

import React, { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { AlertTriangle, BookOpen, CheckCircle2, RefreshCw, Scale } from 'lucide-react'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'
import LegalArticleDrawer from '@/components/dhqghn/LegalArticleDrawer'

const ERROR_REASONS = [
  { id: 'unknown', label: 'Chưa xác định nguyên nhân' },
  { id: 'forgot_definition', label: 'Quên định nghĩa' },
  { id: 'concept_confusion', label: 'Nhầm khái niệm' },
  { id: 'missed_condition', label: 'Bỏ sót điều kiện' },
  { id: 'missed_exception', label: 'Bỏ sót ngoại lệ' },
  { id: 'misunderstood_scenario', label: 'Chưa hiểu tình huống' },
]

export default function DhqghnMistakesPage() {
  const [mistakes, setMistakes] = useState<any[]>([])
  const [includeResolved, setIncludeResolved] = useState(false)
  const [reasonFilter, setReasonFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [needLogin, setNeedLogin] = useState(false)
  const [activeCiteKey, setActiveCiteKey] = useState<string | null>(null)

  const loadMistakes = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ subjectSlug: 'pldc' })
    if (includeResolved) params.set('includeResolved', '1')
    if (reasonFilter) params.set('reason', reasonFilter)

    const res = await dhqghnFetch(`/api/dhqghn/me/mistakes?${params.toString()}`)
    if (res.status === 401) {
      setNeedLogin(true)
      setLoading(false)
      return
    }
    const d = await res.json().catch(() => ({}))
    if (d.success) setMistakes(d.mistakes || [])
    setLoading(false)
  }, [includeResolved, reasonFilter])

  useEffect(() => {
    loadMistakes()
  }, [loadMistakes])

  const handleUpdateMistake = async (id: string, patch: { errorReason?: string; resolved?: boolean }) => {
    setMistakes((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              ...(patch.errorReason !== undefined ? { error_reason: patch.errorReason } : {}),
              ...(patch.resolved !== undefined ? { resolved: patch.resolved } : {}),
            }
          : m
      )
    )
    await dhqghnFetch('/api/dhqghn/me/mistakes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...patch }),
    })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <AlertTriangle className="h-6 w-6 text-rose-500" />
            <span>Sổ tay lỗi sai cá nhân</span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Theo dõi câu trả lời sai, phân loại nguyên nhân nhầm lẫn và luyện lại bằng câu hỏi tương đương để hiểu bản chất.
          </p>
        </div>

        <Link
          href="/dhqghn-dashboard/exercise/pldc?mode=wrong"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white shrink-0"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Ôn lại tất cả câu sai</span>
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs">
        <select
          value={reasonFilter}
          onChange={(e) => setReasonFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3"
        >
          <option value="">Tất cả nguyên nhân sai</option>
          {ERROR_REASONS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>

        <label className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={includeResolved}
            onChange={(e) => setIncludeResolved(e.target.checked)}
            className="rounded border-slate-300 text-blue-600"
          />
          <span>Hiển thị cả câu đã khắc phục</span>
        </label>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
      ) : needLogin ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
          <p className="text-sm text-slate-700 dark:text-slate-300">
            Vui lòng đăng nhập bằng tài khoản SenExam để lưu và theo dõi sổ tay lỗi sai.
          </p>
          <Link
            href="/new-idp?returnUrl=/dhqghn-dashboard/mistakes"
            className="inline-block rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Đăng nhập ngay
          </Link>
        </div>
      ) : mistakes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
          <div className="text-sm font-bold text-slate-900 dark:text-white">
            Chưa có lỗi sai chưa khắc phục trong bộ lọc hiện tại
          </div>
          <p className="text-xs text-slate-500">
            Khi bạn làm sai bất kỳ câu nào trong bài lý thuyết hoặc luyện tập, câu hỏi sẽ tự động được lưu tại đây.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {mistakes.map((m) => (
            <div
              key={m.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-rose-50 dark:bg-rose-950/50 px-2 py-0.5 font-bold text-rose-700 dark:text-rose-300">
                    Sai {m.wrong_count} lần
                  </span>
                  {m.knowledgeUnit && (
                    <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-medium text-slate-700 dark:text-slate-300">
                      {m.knowledgeUnit.title}
                    </span>
                  )}
                  <span className="text-[11px] text-slate-400">
                    Ôn gần nhất: {new Date(m.last_reviewed_at || m.last_wrong_at).toLocaleString('vi-VN')}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleUpdateMistake(m.id, { resolved: !m.resolved })}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                    m.resolved
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {m.resolved ? 'Đã nắm lại' : 'Đánh dấu đã hiểu'}
                </button>
              </div>

              <div className="text-sm font-semibold text-slate-900 dark:text-white">{m.question?.stem_md}</div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                <div className="rounded-lg border border-rose-200 bg-rose-50/70 dark:border-rose-900 dark:bg-rose-950/20 p-2.5">
                  <span className="font-bold text-rose-700 dark:text-rose-300">Bạn đã chọn: </span>
                  <span>{m.selectedOptionText}</span>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/20 p-2.5">
                  <span className="font-bold text-emerald-700 dark:text-emerald-300">Đáp án đúng: </span>
                  <span>{m.correctOptionText}</span>
                </div>
              </div>

              {m.question?.explanation_md && (
                <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3 text-xs text-slate-700 dark:text-slate-300">
                  <strong>Giải thích: </strong>
                  {m.question.explanation_md}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-[11px] font-semibold text-slate-500">Nguyên nhân sai:</label>
                  <select
                    value={m.error_reason || 'unknown'}
                    onChange={(e) => handleUpdateMistake(m.id, { errorReason: e.target.value })}
                    className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs"
                  >
                    {ERROR_REASONS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {m.theoryArticle && (
                    <Link
                      href={m.theoryArticle.href}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                      <span>Đọc lại lý thuyết</span>
                    </Link>
                  )}
                  {(m.legalArticles || []).slice(0, 2).map((la: any) => (
                    <button
                      key={la.cite_key}
                      type="button"
                      onClick={() => setActiveCiteKey(la.cite_key)}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 font-semibold text-sky-700 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300"
                    >
                      <Scale className="h-3.5 w-3.5" />
                      <span>{la.article_number}</span>
                    </button>
                  ))}
                  {m.equivalentQuestionId && (
                    <Link
                      href={`/dhqghn-dashboard/exercise/pldc?questionId=${m.equivalentQuestionId}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 font-semibold text-white"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Luyện câu tương đương</span>
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <LegalArticleDrawer citeKey={activeCiteKey} onClose={() => setActiveCiteKey(null)} />
    </div>
  )
}
