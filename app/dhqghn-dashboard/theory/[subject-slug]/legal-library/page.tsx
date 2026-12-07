'use client'

import React, { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Scale, Search, AlertTriangle, ExternalLink, ArrowLeft, BookOpen } from 'lucide-react'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'
import LegalArticleDrawer from '@/components/dhqghn/LegalArticleDrawer'

export default function DhqghnLegalLibraryPage() {
  const params = useParams()
  const subjectSlug = String(params?.['subject-slug'] || 'pldc')

  const [documents, setDocuments] = useState<any[]>([])
  const [versions, setVersions] = useState<any[]>([])
  const [articles, setArticles] = useState<any[]>([])
  const [selectedDocId, setSelectedDocId] = useState('')
  const [searchQ, setSearchQ] = useState('')
  const [activeCiteKey, setActiveCiteKey] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    dhqghnFetch(`/api/dhqghn/legal?subjectSlug=${encodeURIComponent(subjectSlug)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setDocuments(d.documents || [])
          setVersions(d.versions || [])
          setArticles(d.articles || [])
        }
      })
      .finally(() => setLoading(false))
  }, [subjectSlug])

  const filteredArticles = useMemo(() => {
    const q = searchQ.trim().toLowerCase()
    return articles.filter((a) => {
      if (selectedDocId && a.document_id !== selectedDocId) return false
      if (!q) return true
      return `${a.article_number} ${a.article_title || ''} ${a.study_explanation || ''} ${a.cite_key || ''}`
        .toLowerCase()
        .includes(q)
    })
  }, [articles, selectedDocId, searchQ])

  const versionsByDoc = useMemo(() => {
    const map = new Map<string, any[]>()
    for (const v of versions) {
      if (!map.has(v.document_id)) map.set(v.document_id, [])
      map.get(v.document_id)!.push(v)
    }
    return map
  }, [versions])

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href={`/dhqghn-dashboard/theory/${subjectSlug}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay lại lý thuyết học phần</span>
          </Link>
          <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <Scale className="h-6 w-6 text-sky-600" />
            <span>Thư viện văn bản pháp luật ({subjectSlug.toUpperCase()})</span>
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tra cứu nhanh văn bản, điều luật, hiệu lực thi hành và cảnh báo cập nhật mới giữa các phiên bản luật.
          </p>
        </div>

        <Link
          href={`/dhqghn-dashboard/exercise/${subjectSlug}`}
          className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
        >
          <BookOpen className="h-4 w-4" />
          <span>Luyện tập phần căn cứ luật</span>
        </Link>
      </div>

      {/* Document Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {documents.map((doc) => {
          const docVersions = versionsByDoc.get(doc.id) || []
          const isSelected = selectedDocId === doc.id
          return (
            <div
              key={doc.id}
              className={`rounded-xl border p-4 transition ${
                isSelected
                  ? 'border-sky-600 bg-sky-50/40 dark:bg-sky-950/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-block rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    {doc.code || doc.short_title}
                  </span>
                  <h2 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">{doc.title}</h2>
                  {doc.issuing_body && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{doc.issuing_body}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDocId(isSelected ? '' : doc.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    isSelected
                      ? 'bg-sky-600 text-white'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {isSelected ? 'Đang lọc' : 'Lọc điều luật'}
                </button>
              </div>

              {docVersions.length > 0 && (
                <div className="mt-3 space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-2.5">
                  {docVersions.map((ver) => (
                    <div key={ver.id} className="text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">
                          {ver.version_label}
                          {doc.effective_date ? ` (${doc.effective_date})` : ''}
                        </span>
                        <span className="rounded bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                          {ver.effective_status || 'in_force'}
                        </span>
                      </div>
                      {(ver.diff_warning || ver.amendment_note) && (
                        <div className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50/70 p-2 text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-600" />
                          <span>{ver.diff_warning || ver.amendment_note}</span>
                        </div>
                      )}
                      {doc.official_source_url && (
                        <a
                          href={doc.official_source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sky-600 hover:underline"
                        >
                          Văn bản chính thức <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Search & Article Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Tìm theo số điều (vd: Điều 98, Điều 102) hoặc nội dung tóm tắt..."
              className="h-9 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 text-xs focus:border-sky-500 focus:outline-none"
            />
          </div>
          <span className="text-xs text-slate-500">
            Hiển thị <strong>{filteredArticles.length}</strong> điều luật
          </span>
        </div>

        {loading ? (
          <div className="h-40 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
        ) : filteredArticles.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">Không có điều luật phù hợp bộ lọc.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredArticles.map((art) => (
              <div
                key={art.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-sky-50 dark:bg-sky-950/60 px-2 py-0.5 text-xs font-bold text-sky-700 dark:text-sky-300">
                      {art.article_number}
                    </span>
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      {art.article_title || art.cite_key}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        art.verification_status === 'verified'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                      }`}
                    >
                      {art.verification_status === 'verified' ? 'Đã đối chiếu' : 'Cần đối chiếu VBPL'}
                    </span>
                  </div>
                  {art.study_explanation && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{art.study_explanation}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveCiteKey(art.cite_key)}
                  className="shrink-0 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
                >
                  Xem chi tiết
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <LegalArticleDrawer citeKey={activeCiteKey} onClose={() => setActiveCiteKey(null)} />
    </div>
  )
}
