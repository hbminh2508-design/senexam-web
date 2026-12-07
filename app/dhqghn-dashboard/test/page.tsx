'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { FileCheck2, ArrowRight, Clock } from 'lucide-react'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'

export default function DhqghnTestHubPage() {
  const [subjects, setSubjects] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dhqghnFetch('/api/dhqghn/overview')
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setSubjects((d.subjects || []).filter((s: any) => s.enable_test))
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          <Link href="/dhqghn-dashboard" className="hover:underline">Tổng quan</Link> / Đề kiểm tra
        </div>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
          Danh mục Đề kiểm tra
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Liên kết trực tiếp tới hệ thống phòng thi trực tuyến mô phỏng kỳ thi ĐHQGHN của SenExam.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {subjects.map((s) => (
            <Link
              key={s.id}
              href={`/dhqghn-dashboard/test/${s.slug}`}
              className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-blue-400 dark:hover:border-blue-700 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {s.short_name}
                  </span>
                  {s.testCount === 0 ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600">
                      <Clock className="h-3.5 w-3.5" /> Coming soon
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-blue-600">{s.testCount} đề kiểm tra</span>
                  )}
                </div>
                <h2 className="mt-2 text-base font-bold text-slate-900 dark:text-white">{s.name}</h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{s.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs font-semibold text-blue-600 dark:text-blue-400">
                <span className="inline-flex items-center gap-1.5">
                  <FileCheck2 className="h-4 w-4" /> Xem danh sách đề thi
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
