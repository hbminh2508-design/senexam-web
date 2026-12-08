'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { Search, BookOpen, Scale, CheckSquare, Target } from 'lucide-react'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'
import LegalArticleDrawer from '@/components/dhqghn/LegalArticleDrawer'

export default function DhqghnSearchPage() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [activeCiteKey, setActiveCiteKey] = useState<string | null>(null)

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setResults(null)
      return
    }
    const timer = window.setTimeout(async () => {
      setLoading(true)
      try {
        const res = await dhqghnFetch(`/api/dhqghn/search?subjectSlug=pldc&q=${encodeURIComponent(trimmed)}`)
        const d = await res.json().catch(() => ({}))
        if (d.success) setResults(d)
      } finally {
        setLoading(false)
      }
    }, 260)
    return () => window.clearTimeout(timer)
  }, [query])

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
          <Search className="h-6 w-6 text-blue-600" />
          <span>Tìm kiếm kiến thức toàn học phần</span>
        </h1>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          Tìm nhanh khái niệm, đoạn lý thuyết, điều luật và câu hỏi ôn tập (hỗ trợ tiếng Việt có dấu và không dấu).
        </p>
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nhập từ khóa có dấu hoặc không dấu (vd: nha nuoc phap quyen, Điều 14, cố ý gián tiếp, án lệ)..."
          className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none"
        />
      </div>

      {loading && (
        <div className="h-32 animate-pulse rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
      )}

      {!loading && results && (
        <div className="space-y-6">
          {/* Theory Matches */}
          <section className="space-y-2.5">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              <BookOpen className="h-4 w-4 text-blue-600" />
              <span>Lý thuyết ({results.theoryResults?.length || 0})</span>
            </h2>
            <div className="space-y-2">
              {(results.theoryResults || []).map((r: any) => (
                <Link
                  key={r.id}
                  href={r.href}
                  className="block rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-blue-400"
                >
                  <div className="text-xs font-semibold text-blue-600">{r.lessonTitle}</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{r.sectionTitle}</div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{r.snippet}</p>
                </Link>
              ))}
              {(!results.theoryResults || results.theoryResults.length === 0) && (
                <p className="text-xs text-slate-500">Không tìm thấy đoạn lý thuyết khớp từ khóa.</p>
              )}
            </div>
          </section>

          {/* Knowledge Units & Legal Articles */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <section className="space-y-2.5">
              <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                <Target className="h-4 w-4 text-emerald-600" />
                <span>Đơn vị kiến thức ({results.knowledgeUnitResults?.length || 0})</span>
              </h2>
              <div className="space-y-2">
                {(results.knowledgeUnitResults || []).map((k: any) => (
                  <Link
                    key={k.id}
                    href={k.href}
                    className="block rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs hover:border-emerald-400"
                  >
                    <div className="font-bold text-slate-900 dark:text-white">{k.title}</div>
                    {k.summary && <p className="text-slate-500 mt-0.5 line-clamp-2">{k.summary}</p>}
                  </Link>
                ))}
              </div>
            </section>

            <section className="space-y-2.5">
              <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                <Scale className="h-4 w-4 text-sky-600" />
                <span>Điều luật liên quan ({results.legalResults?.length || 0})</span>
              </h2>
              <div className="space-y-2">
                {(results.legalResults || []).map((l: any) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setActiveCiteKey(l.citeKey)}
                    className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs hover:border-sky-400"
                  >
                    <div className="font-bold text-sky-700 dark:text-sky-300">
                      {l.articleNumber} ({l.docTitle}) — {l.articleTitle}
                    </div>
                    {l.explanation && <p className="text-slate-600 dark:text-slate-300 mt-0.5">{l.explanation}</p>}
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Question Matches */}
          <section className="space-y-2.5">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              <CheckSquare className="h-4 w-4 text-blue-600" />
              <span>Câu hỏi ôn tập ({results.questionResults?.length || 0})</span>
            </h2>
            <div className="space-y-2">
              {(results.questionResults || []).map((q: any) => (
                <Link
                  key={q.id}
                  href={q.href}
                  className="block rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs hover:border-blue-400"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="rounded bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 text-[10px] font-bold uppercase text-blue-700 dark:text-blue-300">
                      {q.cognitiveLevel}
                    </span>
                    <span className="text-[11px] font-semibold text-blue-600">Luyện tập ngay</span>
                  </div>
                  <p className="text-slate-800 dark:text-slate-200">{q.stem}</p>
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}

      <LegalArticleDrawer citeKey={activeCiteKey} onClose={() => setActiveCiteKey(null)} />
    </div>
  )
}
