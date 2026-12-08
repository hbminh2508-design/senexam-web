'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { BarChart3, BookOpen, CheckCircle2, ArrowRight, ShieldCheck, AlertTriangle, Scale, Target } from 'lucide-react'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'

export default function DhqghnProgressPage() {
  const [data, setData] = useState<any>(null)
  const [readiness, setReadiness] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [needLogin, setNeedLogin] = useState(false)

  useEffect(() => {
    Promise.all([
      dhqghnFetch('/api/dhqghn/me/progress').then(async (r) => {
        if (r.status === 401) {
          setNeedLogin(true)
          return null
        }
        return r.json().catch(() => ({}))
      }),
      dhqghnFetch('/api/dhqghn/subjects/pldc/readiness')
        .then((r) => r.json())
        .catch(() => null),
    ])
      .then(([prog, ready]) => {
        if (prog?.success) setData(prog)
        if (ready?.success) setReadiness(ready)
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Tiến độ học tập cá nhân</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Theo dõi tỷ lệ hoàn thành bài lý thuyết và độ chính xác khi ôn tập câu hỏi.
        </p>
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
      ) : needLogin ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
          <p className="text-sm text-slate-700 dark:text-slate-300">
            Vui lòng đăng nhập để lưu và theo dõi tiến độ học tập của bạn.
          </p>
          <Link
            href="/new-idp?returnUrl=/dhqghn-dashboard/progress"
            className="inline-block rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Đăng nhập ngay
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500">Tổng lượt trả lời ôn tập</div>
              <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                {data?.totalAttempts || 0}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500">Số câu trả lời đúng</div>
              <div className="mt-1 text-2xl font-bold text-blue-600">
                {data?.totalCorrect || 0}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500">Tỷ lệ chính xác</div>
              <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                {data?.totalAttempts > 0
                  ? Math.round((data.totalCorrect / data.totalAttempts) * 100)
                  : 0}
                %
              </div>
            </div>
          </div>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-blue-600" /> Tiến độ theo học phần
            </h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {(data?.subjectStats || []).map((s: any) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{s.name}</span>
                    <span className="text-xs font-semibold text-blue-600">{s.progressPercent}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className="h-full rounded-full bg-blue-600" style={{ width: `${s.progressPercent}%` }} />
                  </div>
                  <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Lý thuyết: {s.completedArticles}/{s.totalArticles} bài</span>
                    <span>Ôn tập: {s.correctAttempts}/{s.totalAttempts} câu đúng</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* PLĐC Exam Readiness Breakdown */}
          {readiness?.metrics && (
            <section className="rounded-xl border border-blue-200 dark:border-blue-900 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <ShieldCheck className="h-4 w-4 text-blue-600" />
                    <span>Mức độ sẵn sàng thi học phần {readiness.subject?.short_name || 'PLĐC'}</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tách bạch tỷ lệ đã đọc lý thuyết, mức làm chủ đơn vị kiến thức và độ bao phủ ôn tập.
                  </p>
                </div>
                <Link
                  href="/dhqghn-dashboard/exercise/pldc"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <Target className="h-3.5 w-3.5" />
                  <span>Bắt đầu ôn phần còn thiếu</span>
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                  <div className="text-[11px] text-slate-500">1. Bao phủ tài liệu</div>
                  <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                    {readiness.metrics.documentCoveragePercent ?? readiness.metrics.coveragePercent}%
                  </div>
                  <div className="text-[11px] text-slate-500">Mục kiến thức đối chiếu</div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                  <div className="text-[11px] text-slate-500">2. Đọc lý thuyết</div>
                  <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                    {readiness.metrics.readingPercent}%
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {readiness.metrics.completedLessons}/{readiness.metrics.totalLessons} bài đã đọc xong
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                  <div className="text-[11px] text-slate-500">3. Đã được kiểm tra</div>
                  <div className="mt-1 text-xl font-bold text-blue-600">
                    {readiness.metrics.testedPercent ?? 0}%
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {readiness.metrics.dueQueueCount} mục đến hạn ôn SRS
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                  <div className="text-[11px] text-slate-500">4. Mức độ nắm vững</div>
                  <div className="mt-1 text-xl font-bold text-emerald-600">
                    {readiness.metrics.masteryPercent === null || readiness.metrics.masteryPercent === undefined
                      ? 'Chưa đủ dữ liệu'
                      : `${readiness.metrics.masteryPercent}%`}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {readiness.metrics.masteredCount}/{readiness.metrics.totalKnowledgeUnits} mục đạt chuẩn vững
                  </div>
                </div>
              </div>
              <div className="flex justify-end">
                <Link href="/dhqghn-dashboard/readiness" className="text-xs font-semibold text-blue-600 hover:underline">
                  Mở trang Tổng ôn trước kỳ thi →
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
                <div className="rounded-lg bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 p-3 space-y-1.5">
                  <div className="font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>Điểm yếu / Hay nhầm ({readiness.weakUnits?.length || 0})</span>
                  </div>
                  {(readiness.weakUnits || []).slice(0, 4).map((u: any) => (
                    <div key={u.id} className="truncate text-slate-700 dark:text-slate-300">
                      • {u.title} ({u.masteryScore}%)
                    </div>
                  ))}
                  {(!readiness.weakUnits || readiness.weakUnits.length === 0) && (
                    <div className="text-slate-500">Chưa ghi nhận đơn vị kiến thức yếu.</div>
                  )}
                </div>

                <div className="rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 p-3 space-y-1.5">
                  <div className="font-bold text-amber-800 dark:text-amber-300">
                    Mục chưa từng luyện tập ({readiness.untestedUnits?.length || 0})
                  </div>
                  {(readiness.untestedUnits || []).slice(0, 4).map((u: any) => (
                    <div key={u.id} className="truncate text-slate-700 dark:text-slate-300">
                      • {u.title}
                    </div>
                  ))}
                </div>

                <div className="rounded-lg bg-sky-50/70 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-900 p-3 space-y-1.5">
                  <div className="font-bold text-sky-800 dark:text-sky-300 flex items-center gap-1.5">
                    <Scale className="h-3.5 w-3.5" />
                    <span>Điều luật cần ôn ({readiness.legalToReview?.length || 0})</span>
                  </div>
                  {(readiness.legalToReview || []).slice(0, 4).map((l: any) => (
                    <div key={l.cite_key || l.id} className="truncate text-slate-700 dark:text-slate-300">
                      • {l.article_number}: {l.article_title}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {Array.isArray(data?.recentReadings) && data.recentReadings.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Đọc gần đây</h2>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                {data.recentReadings.map((r: any, idx: number) => (
                  <Link
                    key={idx}
                    href={r.href}
                    className="flex items-center justify-between gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {r.is_completed ? (
                        <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0" />
                      ) : (
                        <BookOpen className="h-4 w-4 text-slate-400 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {r.articleTitle}
                        </div>
                        <div className="text-xs text-slate-500">{r.subjectName}</div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
