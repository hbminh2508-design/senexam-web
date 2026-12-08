'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ShieldCheck,
  Target,
  AlertTriangle,
  Scale,
  BookOpen,
  FileCheck2,
  CheckCircle2,
  Sparkles,
  Clock,
} from 'lucide-react'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'
import LegalArticleDrawer from '@/components/dhqghn/LegalArticleDrawer'

export default function DhqghnReadinessPage() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [activeCiteKey, setActiveCiteKey] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    dhqghnFetch('/api/dhqghn/subjects/pldc/readiness')
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setData(d)
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="h-32 animate-pulse rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
        <div className="h-64 animate-pulse rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
      </div>
    )
  }

  const m = data?.metrics || {}
  const lessons = data?.lessonBreakdown || []

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <ShieldCheck className="h-6 w-6 text-blue-600" />
            <span>Tổng ôn trước kỳ thi — {data?.subject?.name || 'PLĐC'}</span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Đánh giá dựa trên dữ liệu học tập thực tế, tách biệt 4 chỉ số độc lập và ưu tiên các phần bạn còn thiếu hoặc hay nhầm.
          </p>
        </div>

        <Link
          href="/dhqghn-dashboard/test/pldc"
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-blue-600 hover:opacity-90 px-4 py-2 text-xs font-semibold text-white shrink-0"
        >
          <FileCheck2 className="h-4 w-4" />
          <span>Thi thử trên hệ thống thi ĐHQGHN</span>
        </Link>
      </div>

      {/* 4 Distinct Readiness Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-medium text-slate-500">1. Độ bao phủ tài liệu</div>
          <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {m.documentCoveragePercent ?? 0}%
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Mục kiến thức đối chiếu chuẩn hóa</div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-medium text-slate-500">2. Tiến độ đọc lý thuyết</div>
          <div className="mt-1 text-2xl font-bold text-blue-600">{m.readingPercent ?? 0}%</div>
          <div className="mt-1 text-[11px] text-slate-500">
            {m.completedLessons || 0}/{m.totalLessons || 0} bài đã đánh dấu đọc xong
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-medium text-slate-500">3. Tỷ lệ đã được kiểm tra</div>
          <div className="mt-1 text-2xl font-bold text-sky-600">{m.testedPercent ?? 0}%</div>
          <div className="mt-1 text-[11px] text-slate-500">
            {m.testedCount || 0}/{m.totalKnowledgeUnits || 0} mục đã từng làm câu hỏi
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-medium text-slate-500">4. Mức độ nắm vững thực tế</div>
          <div className="mt-1 text-2xl font-bold text-emerald-600">
            {m.masteryPercent === null || m.masteryPercent === undefined
              ? 'Chưa đủ dữ liệu'
              : `${m.masteryPercent}%`}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {m.masteredCount || 0}/{m.totalKnowledgeUnits || 0} mục đạt chuẩn vững (≥75% & streak ≥2)
          </div>
        </div>
      </div>

      {/* 5 Pre-Exam Quick Actions */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Link
          href="/dhqghn-dashboard/exercise/pldc?mode=coverage"
          className="flex flex-col justify-between rounded-xl border border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/40 p-3.5 hover:border-blue-400"
        >
          <Target className="h-5 w-5 text-blue-600 mb-2" />
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">Ôn phần còn thiếu</div>
            <div className="text-[11px] text-slate-500">Ưu tiên theo ma trận</div>
          </div>
        </Link>

        <Link
          href="/dhqghn-dashboard/mistakes"
          className="flex flex-col justify-between rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/30 p-3.5 hover:border-rose-400"
        >
          <AlertTriangle className="h-5 w-5 text-rose-600 mb-2" />
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">Ôn câu hỏi sai</div>
            <div className="text-[11px] text-slate-500">Sổ tay lỗi sai</div>
          </div>
        </Link>

        <Link
          href="/dhqghn-dashboard/theory/pldc/bai-1"
          className="flex flex-col justify-between rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30 p-3.5 hover:border-amber-400"
        >
          <Sparkles className="h-5 w-5 text-amber-600 mb-2" />
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">Ôn trọng tâm</div>
            <div className="text-[11px] text-slate-500">Đọc lý thuyết Bài 1–5</div>
          </div>
        </Link>

        <Link
          href="/dhqghn-dashboard/exercise/pldc?mode=trap"
          className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 hover:border-blue-400"
        >
          <AlertTriangle className="h-5 w-5 text-amber-500 mb-2" />
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">Ôn kiến thức dễ nhầm</div>
            <div className="text-[11px] text-slate-500">Ngoại lệ & bẫy đề thi</div>
          </div>
        </Link>

        <Link
          href="/dhqghn-dashboard/test/pldc"
          className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 hover:border-blue-400"
        >
          <FileCheck2 className="h-5 w-5 text-emerald-600 mb-2" />
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">Thi thử</div>
            <div className="text-[11px] text-slate-500">5 đề mô phỏng ĐHQGHN</div>
          </div>
        </Link>
      </div>

      {/* Per-Lesson Progress (Keeping Bài 6 & Ôn tập cuối kỳ as Coming Soon) */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <BookOpen className="h-4 w-4 text-blue-600" />
          <span>Tiến độ & mức độ làm chủ theo từng bài</span>
        </h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {lessons.map((l: any) => (
            <div key={l.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                {l.status !== 'published' ? (
                  <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                ) : l.hasRead ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <BookOpen className="h-4 w-4 text-slate-400 shrink-0" />
                )}
                <span className="font-semibold text-slate-900 dark:text-white truncate">{l.title}</span>
                {l.status !== 'published' && (
                  <span className="rounded bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                    Coming soon
                  </span>
                )}
              </div>

              {l.status === 'published' && (
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300">
                  <span>{l.hasRead ? 'Đã đọc xong' : 'Chưa đọc xong'}</span>
                  <span>Đã KT: {l.testedKus}/{l.totalKus}</span>
                  <span className="font-semibold text-emerald-600">Vững: {l.masteredKus}/{l.totalKus}</span>
                  {l.articleHref && (
                    <Link href={l.articleHref} className="font-semibold text-blue-600 hover:underline">
                      Mở bài học
                    </Link>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Breakdown Panels: Weak / Untested / Legal */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs">
        <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-900 p-4 space-y-2">
          <div className="font-bold text-rose-700 dark:text-rose-300">
            Kiến thức còn yếu ({data?.weakUnits?.length || 0})
          </div>
          {(data?.weakUnits || []).slice(0, 6).map((u: any) => (
            <Link
              key={u.id}
              href={`/dhqghn-dashboard/exercise/pldc?ku=${u.id}`}
              className="block rounded bg-rose-50/70 dark:bg-rose-950/20 px-2.5 py-1.5 text-slate-800 dark:text-slate-200 hover:bg-rose-100"
            >
              {u.title} ({u.masteryScore}%)
            </Link>
          ))}
          {(!data?.weakUnits || data.weakUnits.length === 0) && (
            <p className="text-slate-500">Chưa ghi nhận đơn vị kiến thức yếu.</p>
          )}
        </div>

        <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-white dark:bg-slate-900 p-4 space-y-2">
          <div className="font-bold text-amber-800 dark:text-amber-300">
            Chưa từng được kiểm tra ({data?.untestedUnits?.length || 0})
          </div>
          {(data?.untestedUnits || []).slice(0, 6).map((u: any) => (
            <Link
              key={u.id}
              href={`/dhqghn-dashboard/exercise/pldc?ku=${u.id}`}
              className="block rounded bg-amber-50/70 dark:bg-amber-950/20 px-2.5 py-1.5 text-slate-800 dark:text-slate-200 hover:bg-amber-100"
            >
              {u.title}
            </Link>
          ))}
          {(!data?.untestedUnits || data.untestedUnits.length === 0) && (
            <p className="text-emerald-600 font-semibold">Bạn đã kiểm tra 100% đơn vị kiến thức!</p>
          )}
        </div>

        <div className="rounded-xl border border-sky-200 dark:border-sky-900 bg-white dark:bg-slate-900 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sky-800 dark:text-sky-300 flex items-center gap-1.5">
              <Scale className="h-3.5 w-3.5" />
              <span>Điều luật cần ôn</span>
            </span>
            <Link href="/dhqghn-dashboard/theory/pldc/legal-library" className="text-[11px] font-semibold text-sky-600 hover:underline">
              Thư viện luật
            </Link>
          </div>
          {(data?.legalToReview || []).slice(0, 6).map((l: any) => (
            <button
              key={l.cite_key || l.id}
              type="button"
              onClick={() => setActiveCiteKey(l.cite_key)}
              className="w-full text-left rounded bg-sky-50/70 dark:bg-sky-950/20 px-2.5 py-1.5 text-slate-800 dark:text-slate-200 hover:bg-sky-100 truncate"
            >
              <strong>{l.article_number}:</strong> {l.article_title}
            </button>
          ))}
        </div>
      </div>

      <LegalArticleDrawer citeKey={activeCiteKey} onClose={() => setActiveCiteKey(null)} />
    </div>
  )
}
