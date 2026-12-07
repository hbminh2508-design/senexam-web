'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { BookOpen, CheckCircle2, Clock, Bookmark, ArrowRight, Layers } from 'lucide-react'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'

export default function DhqghnSubjectTheoryPage() {
  const params = useParams()
  const subjectSlug = String(params?.['subject-slug'] || '')

  const [subject, setSubject] = useState<any>(null)
  const [units, setUnits] = useState<any[]>([])
  const [articles, setArticles] = useState<any[]>([])
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set())
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!subjectSlug) return
    setLoading(true)
    dhqghnFetch(`/api/dhqghn/subjects/${subjectSlug}/theory`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.success) throw new Error(d.error || 'Không thể tải học phần')
        setSubject(d.subject)
        setUnits(d.units || [])
        setArticles(d.articles || [])
        setCompletedIds(new Set(d.completedArticleIds || []))
        setBookmarkedIds(new Set(d.bookmarkedArticleIds || []))
      })
      .catch((e: any) => setError(e?.message || 'Lỗi tải dữ liệu'))
      .finally(() => setLoading(false))
  }, [subjectSlug])

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="h-24 animate-pulse rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
        <div className="h-64 animate-pulse rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
      </div>
    )
  }

  if (error || !subject) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-6 text-center">
        <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
          {error || 'Không tìm thấy học phần'}
        </p>
        <Link href="/dhqghn-dashboard" className="mt-3 inline-block text-xs font-semibold text-blue-600 hover:underline">
          Quay lại Tổng quan
        </Link>
      </div>
    )
  }

  const unassignedArticles = articles.filter((a) => !a.unit_id)

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Link href="/dhqghn-dashboard" className="hover:underline">Tổng quan</Link>
          <span>/</span>
          <Link href="/dhqghn-dashboard/theory" className="hover:underline">Lý thuyết</Link>
          <span>/</span>
          <span className="font-medium text-slate-800 dark:text-slate-200">{subject.short_name}</span>
        </div>

        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{subject.name}</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{subject.description}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={`/dhqghn-dashboard/exercise/${subject.slug}`}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Câu hỏi ôn tập
            </Link>
            <Link
              href={`/dhqghn-dashboard/test/${subject.slug}`}
              className="rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-2 text-xs font-semibold text-white"
            >
              Đề kiểm tra
            </Link>
          </div>
        </div>
      </div>

      {articles.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
          <Clock className="mx-auto h-8 w-8 text-amber-500" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Chưa có tài liệu lý thuyết được kiểm chứng
          </h2>
          <p className="mx-auto max-w-md text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Học phần này đang ở trạng thái Coming soon. Ban biên tập chỉ xuất bản nội dung khi có nguồn tài liệu chính xác và được kiểm duyệt.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {units.map((u, idx) => {
            const unitArticles = articles.filter((a) => a.unit_id === u.id)
            return (
              <section
                key={u.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
              >
                <div className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-5 py-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Layers className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      {subject.unit_label} {idx + 1}: {u.title}
                    </h2>
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {unitArticles.length} bài
                  </span>
                </div>

                {unitArticles.length === 0 ? (
                  <div className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
                    Chưa có bài viết trong mục này.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {unitArticles.map((art) => (
                      <Link
                        key={art.id}
                        href={`/dhqghn-dashboard/theory/${subject.slug}/${art.slug}`}
                        className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <div className="min-w-0 flex items-start gap-3">
                          {completedIds.has(art.id) ? (
                            <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                          ) : (
                            <BookOpen className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                              {art.title}
                            </div>
                            {art.summary && (
                              <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                                {art.summary}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0 text-xs text-slate-500 dark:text-slate-400">
                          {bookmarkedIds.has(art.id) && (
                            <Bookmark className="h-3.5 w-3.5 text-blue-600 fill-blue-600" />
                          )}
                          <span>{art.reading_time_minutes || 5} phút đọc</span>
                          <ArrowRight className="h-4 w-4" />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            )
          })}

          {unassignedArticles.length > 0 && (
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-5 py-3.5">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Bài học khác
                </h2>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {unassignedArticles.map((art) => (
                  <Link
                    key={art.id}
                    href={`/dhqghn-dashboard/theory/${subject.slug}/${art.slug}`}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <BookOpen className="h-4 w-4 text-slate-400 shrink-0" />
                      <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {art.title}
                      </span>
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
