'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { BarChart3, BookOpen, CheckCircle2, ArrowRight } from 'lucide-react'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'

export default function DhqghnProgressPage() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [needLogin, setNeedLogin] = useState(false)

  useEffect(() => {
    dhqghnFetch('/api/dhqghn/me/progress')
      .then(async (r) => {
        if (r.status === 401) {
          setNeedLogin(true)
          return
        }
        const d = await r.json().catch(() => ({}))
        if (d.success) setData(d)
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
