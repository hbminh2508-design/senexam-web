'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Clock, FileCheck2, ExternalLink, ArrowRight } from 'lucide-react'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'

const TEST_TYPE_LABELS: Record<string, string> = {
  midterm: 'Giữa kỳ',
  final: 'Cuối kỳ',
  practice: 'Đề luyện tập',
  reference: 'Đề tham khảo',
}

export default function DhqghnSubjectTestCatalogPage() {
  const params = useParams()
  const subjectSlug = String(params?.['subject-slug'] || '')

  const [subject, setSubject] = useState<any>(null)
  const [tests, setTests] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!subjectSlug) return
    setLoading(true)
    dhqghnFetch(`/api/dhqghn/subjects/${subjectSlug}/tests`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.success) throw new Error(d.error || 'Không thể tải danh mục đề thi')
        setSubject(d.subject)
        setTests(d.tests || [])
      })
      .catch((e: any) => setError(e?.message || 'Lỗi tải dữ liệu'))
      .finally(() => setLoading(false))
  }, [subjectSlug])

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl h-64 animate-pulse rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
    )
  }

  if (error || !subject) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 p-6 text-center">
        <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
          {error || 'Không tìm thấy học phần'}
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Link href="/dhqghn-dashboard" className="hover:underline">Tổng quan</Link>
          <span>/</span>
          <Link href="/dhqghn-dashboard/test" className="hover:underline">Đề kiểm tra</Link>
          <span>/</span>
          <span className="font-medium text-slate-800 dark:text-slate-200">{subject.short_name}</span>
        </div>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
          Danh mục đề kiểm tra: {subject.name}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Nhấn Làm bài để chuyển tiếp tới hệ thống thi trực tuyến ĐHQGHN đã tích hợp trên SenExam.
        </p>
      </div>

      {tests.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
          <Clock className="mx-auto h-8 w-8 text-amber-500" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Chưa có đề kiểm tra được công bố
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ban biên tập sẽ bổ sung đề thi từ hệ thống thi SenExam khi hoàn tất kiểm duyệt nguồn.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {tests.map((t) => {
            const isComingSoon = t.status === 'coming_soon' || !t.launchHref
            return (
              <div
                key={t.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                      {TEST_TYPE_LABELS[t.test_type] || t.test_type}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {t.question_count > 0 ? `${t.question_count} câu • ` : ''}
                      {t.duration_minutes} phút
                    </span>
                  </div>

                  <h2 className="text-base font-bold text-slate-900 dark:text-white">{t.title}</h2>

                  {t.source_label && (
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Nguồn: {t.source_label}
                    </div>
                  )}

                  {t.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {t.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3">
                  {isComingSoon ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600">
                      <Clock className="h-4 w-4" /> Coming soon
                    </span>
                  ) : t.isExternal ? (
                    <a
                      href={t.launchHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
                    >
                      <FileCheck2 className="h-4 w-4" />
                      <span>{t.button_label || 'Làm bài'}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <Link
                      href={t.launchHref}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
                    >
                      <FileCheck2 className="h-4 w-4" />
                      <span>{t.button_label || 'Làm bài'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
