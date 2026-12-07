'use client'

import React, { useEffect, useState } from 'react'
import { Scale, Plus, ExternalLink, AlertTriangle } from 'lucide-react'
import DhqghnAdminGuard from '@/components/dhqghn/DhqghnAdminGuard'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'

function LegalDocumentsWorkspace() {
  const [subjects, setSubjects] = useState<any[]>([])
  const [documents, setDocuments] = useState<any[]>([])
  const [versions, setVersions] = useState<any[]>([])
  const [articles, setArticles] = useState<any[]>([])
  const [msg, setMsg] = useState('')

  // New Article Form
  const [selectedDocId, setSelectedDocId] = useState('')
  const [selectedVersionId, setSelectedVersionId] = useState('')
  const [citeKey, setCiteKey] = useState('')
  const [articleNumber, setArticleNumber] = useState('')
  const [articleTitle, setArticleTitle] = useState('')
  const [summaryMd, setSummaryMd] = useState('')
  const [fullText, setFullText] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [verificationStatus, setVerificationStatus] = useState<'verified' | 'needs_verification'>('verified')

  // New Version Form
  const [verDocId, setVerDocId] = useState('')
  const [verLabel, setVerLabel] = useState('')
  const [verEffectiveFrom, setVerEffectiveFrom] = useState('')
  const [verDiffSummary, setVerDiffSummary] = useState('')
  const [verUrl, setVerUrl] = useState('')

  const loadData = async () => {
    const [subRes, legalRes] = await Promise.all([
      dhqghnFetch('/api/dhqghn/admin/subjects').then((r) => r.json()),
      dhqghnFetch('/api/dhqghn/admin/legal').then((r) => r.json()),
    ])
    if (subRes.success) setSubjects(subRes.subjects || [])
    if (legalRes.success) {
      setDocuments(legalRes.documents || [])
      setVersions(legalRes.versions || [])
      setArticles(legalRes.articles || [])
      if (!selectedDocId && legalRes.documents?.[0]?.id) {
        setSelectedDocId(legalRes.documents[0].id)
        setVerDocId(legalRes.documents[0].id)
      }
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg('')
    const res = await dhqghnFetch('/api/dhqghn/admin/legal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'article',
        documentId: selectedDocId,
        versionId: selectedVersionId || null,
        citeKey,
        articleNumber,
        articleTitle,
        studyExplanation: summaryMd,
        fullText: fullText || '',
        officialUrl: sourceUrl || '',
        verificationStatus,
      }),
    })
    const d = await res.json().catch(() => ({}))
    if (d.success) {
      setMsg('Đã lưu điều luật.')
      setCiteKey('')
      setArticleNumber('')
      setArticleTitle('')
      setSummaryMd('')
      setFullText('')
      await loadData()
    } else {
      setMsg(d.error || 'Lỗi lưu điều luật')
    }
  }

  const handleSaveVersion = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg('')
    const res = await dhqghnFetch('/api/dhqghn/admin/legal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'version',
        documentId: verDocId,
        versionLabel: verLabel,
        amendmentNote: verEffectiveFrom ? `Hiệu lực từ ${verEffectiveFrom}` : '',
        diffWarning: verDiffSummary || '',
        effectiveStatus: 'in_force',
      }),
    })
    const d = await res.json().catch(() => ({}))
    if (d.success) {
      setMsg('Đã thêm phiên bản văn bản pháp luật.')
      setVerLabel('')
      setVerDiffSummary('')
      await loadData()
    } else {
      setMsg(d.error || 'Lỗi thêm phiên bản')
    }
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-950/40 px-3 py-2 text-xs font-medium text-blue-700 dark:text-blue-200">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Form thêm phiên bản / cảnh báo cập nhật luật */}
        <form
          onSubmit={handleSaveVersion}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
        >
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <span>Thêm phiên bản / cảnh báo cập nhật văn bản</span>
          </h2>
          <select
            value={verDocId}
            onChange={(e) => setVerDocId(e.target.value)}
            className="h-9 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          >
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.code || doc.short_title} — {doc.title}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              required
              value={verLabel}
              onChange={(e) => setVerLabel(e.target.value)}
              placeholder="Nhãn phiên bản (vd: Sửa đổi 2025)"
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
            />
            <input
              type="date"
              value={verEffectiveFrom}
              onChange={(e) => setVerEffectiveFrom(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
            />
          </div>
          <input
            value={verUrl}
            onChange={(e) => setVerUrl(e.target.value)}
            placeholder="Link văn bản chính thức (vbpl.vn / quochoi.vn)..."
            className="h-9 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <textarea
            rows={2}
            value={verDiffSummary}
            onChange={(e) => setVerDiffSummary(e.target.value)}
            placeholder="Ghi chú điểm thay đổi giữa phiên bản giáo trình cũ và luật mới..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Lưu phiên bản</span>
          </button>
        </form>

        {/* Form thêm / cập nhật điều luật */}
        <form
          onSubmit={handleSaveArticle}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
        >
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Scale className="h-4 w-4 text-sky-600" />
            <span>Thêm / Cập nhật Điều luật & Trạng thái đối chiếu</span>
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
            >
              {documents.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.code || doc.short_title}
                </option>
              ))}
            </select>
            <select
              value={selectedVersionId}
              onChange={(e) => setSelectedVersionId(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
            >
              <option value="">-- Chọn phiên bản --</option>
              {versions
                .filter((v) => !selectedDocId || v.document_id === selectedDocId)
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.version_label}
                  </option>
                ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              required
              value={citeKey}
              onChange={(e) => setCiteKey(e.target.value)}
              placeholder="cite_key (vd: HP2013-D98)"
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
            />
            <input
              required
              value={articleNumber}
              onChange={(e) => setArticleNumber(e.target.value)}
              placeholder="Số điều (vd: Điều 98)"
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
            />
            <select
              value={verificationStatus}
              onChange={(e) => setVerificationStatus(e.target.value as any)}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
            >
              <option value="verified">Đã đối chiếu VBPL</option>
              <option value="needs_verification">Cần đối chiếu VBPL</option>
            </select>
          </div>
          <input
            value={articleTitle}
            onChange={(e) => setArticleTitle(e.target.value)}
            placeholder="Tên / Nội dung chính của điều luật..."
            className="h-9 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <input
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="URL VBPL (tùy chọn)..."
            className="h-9 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <textarea
            rows={2}
            value={summaryMd}
            onChange={(e) => setSummaryMd(e.target.value)}
            placeholder="Tóm tắt trọng tâm thi cử..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 text-xs"
          />
          <textarea
            rows={3}
            value={fullText}
            onChange={(e) => setFullText(e.target.value)}
            placeholder="Nguyên văn điều luật (chỉ nhập khi đã đối chiếu văn bản chính thống)..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Lưu điều luật</span>
          </button>
        </form>
      </div>

      {/* Articles Inventory */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Danh sách điều luật hiện có ({articles.length}) — Học phần ({subjects.length})
        </h3>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto">
          {articles.map((art) => (
            <div key={art.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <code className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold">
                    #law:{art.cite_key}
                  </code>
                  <span className="font-bold text-slate-900 dark:text-white">{art.article_number}</span>
                  <span className="text-slate-600 dark:text-slate-300 truncate">{art.article_title}</span>
                </div>
                {art.study_explanation && (
                  <p className="text-[11px] text-slate-500 line-clamp-1">{art.study_explanation}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                    art.verification_status === 'verified'
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                  }`}
                >
                  {art.verification_status}
                </span>
                {art.official_url && (
                  <a
                    href={art.official_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-600 hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function DhqghnAdminLegalDocumentsPage() {
  return (
    <DhqghnAdminGuard>
      {() => <LegalDocumentsWorkspace />}
    </DhqghnAdminGuard>
  )
}
