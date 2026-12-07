'use client'

import React, { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import {
  BookOpen,
  Scale,
  Search,
  CheckSquare,
  FileCheck2,
  ArrowRight,
  Clock,
  AlertCircle,
  RefreshCw,
} from 'lucide-react'
import { dhqghnFetch, type DhqghnActorClient } from '@/components/dhqghn/dhqghnClient'

interface SubjectItem {
  id: string
  slug: string
  name: string
  short_name: string
  code: string
  icon: string
  thumbnail_url: string
  description: string
  unit_label: string
  status: string
  enable_theory: boolean
  enable_exercise: boolean
  enable_test: boolean
  sort_order: number
  theoryCount: number
  questionCount: number
  testCount: number
  completedTheoryCount: number
  progressPercent: number
}

function SubjectIcon({ icon }: { icon: string }) {
  if (icon === 'scale') return <Scale className="h-5 w-5 text-blue-600 dark:text-blue-400" />
  return <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
}

export default function DhqghnOverviewPage() {
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [actor, setActor] = useState<DhqghnActorClient | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'coming_soon'>('all')
  const [sortBy, setSortBy] = useState<'order' | 'name' | 'progress'>('order')

  const loadData = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await dhqghnFetch('/api/dhqghn/overview')
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Không thể tải danh sách học phần')
      }
      setSubjects(data.subjects || [])
      setActor(data.actor || null)
    } catch (err: any) {
      setError(err?.message || 'Lỗi kết nối máy chủ')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = subjects.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false
      if (!q) return true
      return (
        s.name.toLowerCase().includes(q) ||
        s.short_name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      )
    })

    if (sortBy === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'vi'))
    } else if (sortBy === 'progress') {
      list = [...list].sort((a, b) => b.progressPercent - a.progressPercent)
    }
    return list
  }, [subjects, query, statusFilter, sortBy])

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Tổng quan học phần
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Tra cứu lý thuyết trọng tâm, ngân hàng câu hỏi ôn tập và danh mục đề kiểm tra theo học phần.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{subjects.length} học phần</span>
        </div>
      </div>

      {/* Quick Module Shortcuts */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Link
          href="/dhqghn-dashboard/theory"
          className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/60">
              <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">Lý thuyết</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Đọc bài giảng & ghi chú</div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>

        <Link
          href="/dhqghn-dashboard/exercise"
          className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/60">
              <CheckSquare className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">Câu hỏi ôn tập</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Luyện tập theo bài & chủ đề</div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>

        <Link
          href="/dhqghn-dashboard/test"
          className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/60">
              <FileCheck2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">Đề kiểm tra</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Làm bài trên hệ thống thi SenExam</div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>
      </div>

      {/* Search, Filter & Sort Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên học phần, tên viết tắt hoặc mã môn..."
            className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Lọc trạng thái học phần"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="published">Đã mở học</option>
            <option value="coming_soon">Coming soon</option>
          </select>

          <select
            aria-label="Sắp xếp học phần"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="order">Thứ tự mặc định</option>
            <option value="name">Tên học phần (A–Z)</option>
            <option value="progress">Tiến độ học tập</option>
          </select>
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-56 animate-pulse rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
            />
          ))}
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-5 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-rose-900 dark:text-rose-200">
                Không thể tải dữ liệu học phần
              </h3>
              <p className="mt-1 text-xs text-rose-700 dark:text-rose-300">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-2 text-xs font-semibold text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filtered.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
            Không có học phần phù hợp
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái.
          </p>
        </div>
      )}

      {/* Subject Cards Grid */}
      {!loading && !error && filtered.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((subj) => {
            const totalPublished = subj.theoryCount + subj.questionCount + subj.testCount
            const isComingSoon = subj.status === 'coming_soon' || totalPublished === 0
            return (
              <div
                key={subj.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 transition-colors hover:border-blue-300 dark:hover:border-blue-800"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-blue-100 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/50">
                        <SubjectIcon icon={subj.icon} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                            {subj.short_name}
                          </span>
                          {subj.code && (
                            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              {subj.code}
                            </span>
                          )}
                        </div>
                        <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                          {subj.name}
                        </h2>
                      </div>
                    </div>

                    {isComingSoon ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                        <Clock className="h-3 w-3" />
                        <span>Coming soon</span>
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 rounded-full border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                        Đang mở
                      </span>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-2">
                    {subj.description || 'Chưa có mô tả học phần.'}
                  </p>

                  {/* Published Content Counts */}
                  <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-slate-600 dark:text-slate-300">
                    <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2.5 py-1">
                      {subj.theoryCount} bài lý thuyết
                    </span>
                    <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2.5 py-1">
                      {subj.questionCount} câu hỏi
                    </span>
                    <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2.5 py-1">
                      {subj.testCount} đề kiểm tra
                    </span>
                  </div>

                  {/* Personal Progress */}
                  {actor && subj.theoryCount > 0 && (
                    <div className="space-y-1 pt-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Tiến độ cá nhân</span>
                        <span className="font-semibold text-blue-600 dark:text-blue-400">
                          {subj.completedTheoryCount}/{subj.theoryCount} bài ({subj.progressPercent}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-blue-600 transition-all"
                          style={{ width: `${subj.progressPercent}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Footer */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3.5">
                  <div className="flex items-center gap-1.5">
                    {subj.enable_theory && (
                      <Link
                        href={`/dhqghn-dashboard/theory/${subj.slug}`}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        Lý thuyết
                      </Link>
                    )}
                    {subj.enable_exercise && (
                      <Link
                        href={`/dhqghn-dashboard/exercise/${subj.slug}`}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        Ôn tập
                      </Link>
                    )}
                    {subj.enable_test && (
                      <Link
                        href={`/dhqghn-dashboard/test/${subj.slug}`}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        Đề thi
                      </Link>
                    )}
                  </div>

                  <Link
                    href={`/dhqghn-dashboard/theory/${subj.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors"
                  >
                    <span>{subj.completedTheoryCount > 0 ? 'Tiếp tục học' : 'Mở'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
