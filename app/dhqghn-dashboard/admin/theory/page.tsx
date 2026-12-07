'use client'

import React, { useEffect, useState } from 'react'
import { Plus, Save, Eye, Copy, Trash2, Upload, Sparkles } from 'lucide-react'
import DhqghnAdminGuard from '@/components/dhqghn/DhqghnAdminGuard'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'
import TheoryMarkdownRenderer from '@/components/dhqghn/TheoryMarkdownRenderer'
import { canPublishContent, type VnuRole } from '@/lib/dhqghnUtils'

function TheoryEditorWorkspace({ actorRole }: { actorRole: VnuRole }) {
  const [subjects, setSubjects] = useState<any[]>([])
  const [units, setUnits] = useState<any[]>([])
  const [articles, setArticles] = useState<any[]>([])
  const [sources, setSources] = useState<any[]>([])
  const [legalArticles, setLegalArticles] = useState<any[]>([])
  const [selectedCiteKey, setSelectedCiteKey] = useState('')
  const [selectedSubjectId, setSelectedSubjectId] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [previewMode, setPreviewMode] = useState(false)
  const [msg, setMsg] = useState('')

  // Article Fields
  const [unitId, setUnitId] = useState('')
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [contentMd, setContentMd] = useState('')
  const [editorialHighlightsText, setEditorialHighlightsText] = useState('')
  const [readingMinutes, setReadingMinutes] = useState(5)
  const [status, setStatus] = useState('draft')
  const [selectedSourceIds, setSelectedSourceIds] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)

  // Quick Add Source
  const [sourceTitle, setSourceTitle] = useState('')
  const [sourceAuthor, setSourceAuthor] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')

  const loadData = async () => {
    const [subRes, artRes, srcRes, legalRes] = await Promise.all([
      dhqghnFetch('/api/dhqghn/admin/subjects').then((r) => r.json()),
      dhqghnFetch('/api/dhqghn/admin/theory').then((r) => r.json()),
      dhqghnFetch('/api/dhqghn/admin/sources').then((r) => r.json()),
      dhqghnFetch('/api/dhqghn/admin/legal').then((r) => r.json()),
    ])
    if (subRes.success) {
      setSubjects(subRes.subjects || [])
      setUnits(subRes.units || [])
      if (!selectedSubjectId && subRes.subjects?.[0]?.id) {
        setSelectedSubjectId(subRes.subjects[0].id)
      }
    }
    if (artRes.success) setArticles(artRes.articles || [])
    if (srcRes.success) setSources(srcRes.sources || [])
    if (legalRes.success) setLegalArticles(legalRes.articles || [])
  }

  useEffect(() => {
    loadData()
  }, [])

  // Auto-save draft while editing an existing article
  useEffect(() => {
    if (!editingId || status !== 'draft') return
    const timer = window.setTimeout(() => {
      dhqghnFetch('/api/dhqghn/admin/theory', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingId,
          title,
          summary,
          contentMd,
          unitId: unitId || null,
        }),
      }).catch(() => {})
    }, 3000)
    return () => window.clearTimeout(timer)
  }, [editingId, status, title, summary, contentMd, unitId])

  const resetForm = () => {
    setEditingId(null)
    setTitle('')
    setSummary('')
    setContentMd('')
    setEditorialHighlightsText('')
    setReadingMinutes(5)
    setStatus('draft')
    setSelectedSourceIds([])
  }

  const selectArticleForEdit = (art: any) => {
    setEditingId(art.id)
    setSelectedSubjectId(art.subject_id)
    setUnitId(art.unit_id || '')
    setTitle(art.title)
    setSummary(art.summary || '')
    setContentMd(art.content_md || '')
    const hlList = Array.isArray(art.editorial_highlights)
      ? art.editorial_highlights.map((x: any) => (typeof x === 'string' ? x : x.text || '')).join('\n')
      : ''
    setEditorialHighlightsText(hlList)
    setReadingMinutes(art.reading_time_minutes || 5)
    setStatus(art.status || 'draft')
    setSelectedSourceIds(Array.isArray(art.source_ids) ? art.source_ids : [])
    setPreviewMode(false)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg('')
    const editorialHighlights = editorialHighlightsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)

    const payload = {
      id: editingId || undefined,
      subjectId: selectedSubjectId,
      unitId: unitId || null,
      title,
      summary,
      contentMd,
      editorialHighlights,
      sourceIds: selectedSourceIds,
      readingTimeMinutes: readingMinutes,
      status,
    }

    const res = await dhqghnFetch('/api/dhqghn/admin/theory', {
      method: editingId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const d = await res.json().catch(() => ({}))
    if (!res.ok) {
      setMsg(d.error || 'Không thể lưu bài lý thuyết')
      return
    }
    setEditingId(d.article?.id || editingId)
    setMsg('Đã lưu bài lý thuyết thành công')
    loadData()
  }

  const handleDuplicate = async (id: string) => {
    const res = await dhqghnFetch('/api/dhqghn/admin/theory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ duplicateFromId: id }),
    })
    if (res.ok) {
      setMsg('Đã nhân bản bài viết sang bản nháp mới')
      loadData()
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Xác nhận xóa mềm (lưu trữ) bài lý thuyết này?')) return
    const res = await dhqghnFetch(`/api/dhqghn/admin/theory?id=${id}`, { method: 'DELETE' })
    if (res.ok) {
      if (editingId === id) resetForm()
      loadData()
    }
  }

  const insertSnippet = (snippet: string) => {
    setContentMd((prev) => `${prev}${prev ? '\n\n' : ''}${snippet}`)
  }

  const handleUploadAsset = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('folder', 'theory')
    const res = await dhqghnFetch('/api/dhqghn/admin/upload', { method: 'POST', body: fd })
    const d = await res.json().catch(() => ({}))
    setUploading(false)
    if (d.success && d.url) {
      if (file.type === 'application/pdf') {
        insertSnippet(`[Tài liệu đính kèm: ${file.name}](${d.url})`)
      } else {
        insertSnippet(`![${file.name}](${d.url})`)
      }
      setMsg('Đã tải tệp lên Supabase Storage và chèn vào bài viết')
    } else {
      setMsg(d.error || 'Tải tệp thất bại')
    }
  }

  const handleAddSource = async () => {
    if (!sourceTitle.trim()) return
    const res = await dhqghnFetch('/api/dhqghn/admin/sources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subjectId: selectedSubjectId || null,
        title: sourceTitle,
        authorOrOrg: sourceAuthor,
        urlOrFile: sourceUrl,
        verificationStatus: 'verified',
      }),
    })
    const d = await res.json().catch(() => ({}))
    if (d.success && d.source) {
      setSourceTitle('')
      setSourceAuthor('')
      setSourceUrl('')
      setSources((prev) => [d.source, ...prev])
      setSelectedSourceIds((prev) => [...prev, d.source.id])
    }
  }

  const subjectUnits = units.filter((u) => u.subject_id === selectedSubjectId)
  const subjectArticles = articles.filter((a) => !selectedSubjectId || a.subject_id === selectedSubjectId)

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
      {/* Article List Sidebar */}
      <aside className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 h-fit">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase text-slate-500">Danh sách bài</span>
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-1 rounded bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white"
          >
            <Plus className="h-3 w-3" /> Bài mới
          </button>
        </div>

        <select
          value={selectedSubjectId}
          onChange={(e) => setSelectedSubjectId(e.target.value)}
          className="h-9 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs"
        >
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>

        <div className="space-y-1.5 max-h-[520px] overflow-y-auto">
          {subjectArticles.map((art) => (
            <div
              key={art.id}
              className={`rounded-lg border p-2.5 text-xs space-y-1.5 ${
                editingId === art.id
                  ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/40'
                  : 'border-slate-100 dark:border-slate-800'
              }`}
            >
              <button
                type="button"
                onClick={() => selectArticleForEdit(art)}
                className="block w-full text-left font-semibold text-slate-900 dark:text-white truncate"
              >
                {art.title}
              </button>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span className="uppercase">{art.status}</span>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => handleDuplicate(art.id)} title="Nhân bản">
                    <Copy className="h-3 w-3 hover:text-blue-600" />
                  </button>
                  {canPublishContent(actorRole) && (
                    <button type="button" onClick={() => handleDelete(art.id)} title="Xóa mềm">
                      <Trash2 className="h-3 w-3 hover:text-rose-600" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* Rich Editor & Live Preview */}
      <form
        onSubmit={handleSave}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        {msg && (
          <div className="rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-950/40 px-3 py-2 text-xs font-medium text-blue-700 dark:text-blue-200">
            {msg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {editingId ? 'Chỉnh sửa bài lý thuyết' : 'Soạn bài lý thuyết mới'}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{previewMode ? 'Quay lại soạn thảo' : 'Xem trước'}</span>
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Lưu bài viết</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tiêu đề bài lý thuyết..."
            className="h-10 sm:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-medium"
          />
          <select
            value={unitId}
            onChange={(e) => setUnitId(e.target.value)}
            className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          >
            <option value="">-- Chọn Chương / Bài --</option>
            {subjectUnits.map((u) => (
              <option key={u.id} value={u.id}>{u.title}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Tóm tắt ngắn nội dung bài học..."
            className="h-10 sm:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold"
          >
            <option value="draft">Draft (Bản nháp)</option>
            <option value="in_review">In review (Chờ duyệt)</option>
            {canPublishContent(actorRole) && <option value="published">Published (Xuất bản)</option>}
            {canPublishContent(actorRole) && <option value="hidden">Hidden (Ẩn)</option>}
          </select>
        </div>

        {/* Formatting & Block Toolbar */}
        {!previewMode && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2 text-xs">
            <button type="button" onClick={() => insertSnippet('## Tiêu đề mục chính')} className="rounded px-2 py-1 hover:bg-white dark:hover:bg-slate-700 font-semibold">H2</button>
            <button type="button" onClick={() => insertSnippet('### Tiêu đề mục phụ')} className="rounded px-2 py-1 hover:bg-white dark:hover:bg-slate-700 font-semibold">H3</button>
            <button type="button" onClick={() => insertSnippet('| Khái niệm A | Khái niệm B |\n| --- | --- |\n| Đặc điểm 1 | Đặc điểm 2 |')} className="rounded px-2 py-1 hover:bg-white dark:hover:bg-slate-700">Bảng so sánh</button>
            <button type="button" onClick={() => insertSnippet('$$\\text{Công thức: } E = mc^2$$')} className="rounded px-2 py-1 hover:bg-white dark:hover:bg-slate-700">Công thức LaTeX</button>
            <button type="button" onClick={() => insertSnippet('> **Lưu ý trọng tâm:** Nội dung cần chú ý...')} className="rounded px-2 py-1 hover:bg-white dark:hover:bg-slate-700">Khung lưu ý</button>
            {legalArticles.length > 0 && (
              <div className="inline-flex items-center gap-1 rounded border border-sky-200 dark:border-sky-800 bg-white dark:bg-slate-900 px-1.5 py-0.5">
                <select
                  value={selectedCiteKey}
                  onChange={(e) => setSelectedCiteKey(e.target.value)}
                  className="bg-transparent text-[11px] max-w-[170px] focus:outline-none"
                >
                  <option value="">-- Chọn điều luật --</option>
                  {legalArticles.map((art: any) => (
                    <option key={art.cite_key} value={art.cite_key}>
                      {art.article_number} ({art.cite_key})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const art = legalArticles.find((a: any) => a.cite_key === selectedCiteKey)
                    if (art) {
                      insertSnippet(`[${art.article_number}](#law:${art.cite_key})`)
                    }
                  }}
                  className="rounded bg-sky-600 px-2 py-0.5 text-[11px] font-semibold text-white"
                >
                  Chèn căn cứ
                </button>
              </div>
            )}
            <label className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 hover:bg-white dark:hover:bg-slate-700 text-blue-600 font-semibold">
              <Upload className="h-3.5 w-3.5" />
              <span>{uploading ? 'Đang tải...' : 'Tải ảnh/PDF'}</span>
              <input type="file" accept="image/*,.pdf" className="hidden" onChange={handleUploadAsset} />
            </label>
          </div>
        )}

        {previewMode ? (
          <div className="min-h-[360px] rounded-xl border border-slate-200 dark:border-slate-700 p-6">
            <TheoryMarkdownRenderer content={contentMd} fontScale="base" />
          </div>
        ) : (
          <textarea
            rows={16}
            value={contentMd}
            onChange={(e) => setContentMd(e.target.value)}
            placeholder="Soạn nội dung Markdown + LaTeX ($...$ hoặc $$...$$) tại đây..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3.5 font-mono text-xs leading-6"
          />
        )}

        {/* Editorial Highlights */}
        <div className="space-y-1.5">
          <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" /> Trọng tâm ban biên tập (mỗi dòng 1 ý)
          </label>
          <textarea
            rows={3}
            value={editorialHighlightsText}
            onChange={(e) => setEditorialHighlightsText(e.target.value)}
            placeholder="Nhập các ý trọng tâm ban biên tập muốn ghim đầu bài học..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 text-xs"
          />
        </div>

        {/* Academic Sources Picker */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300">Nguồn tài liệu tham khảo</div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              value={sourceTitle}
              onChange={(e) => setSourceTitle(e.target.value)}
              placeholder="Tên giáo trình / tài liệu..."
              className="h-8 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs"
            />
            <input
              value={sourceAuthor}
              onChange={(e) => setSourceAuthor(e.target.value)}
              placeholder="Tác giả / NXB..."
              className="h-8 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs"
            />
            <input
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="URL (nếu có)"
              className="h-8 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs"
            />
            <button
              type="button"
              onClick={handleAddSource}
              className="h-8 rounded bg-slate-800 dark:bg-blue-600 text-xs font-semibold text-white"
            >
              Thêm nguồn
            </button>
          </div>
          {sources.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {sources.map((src) => {
                const checked = selectedSourceIds.includes(src.id)
                return (
                  <label key={src.id} className="inline-flex items-center gap-1.5 rounded border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px]">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setSelectedSourceIds((prev) =>
                          e.target.checked ? [...prev, src.id] : prev.filter((id) => id !== src.id)
                        )
                      }
                    />
                    <span>{src.title}</span>
                  </label>
                )
              })}
            </div>
          )}
        </div>
      </form>
    </div>
  )
}

export default function DhqghnAdminTheoryPage() {
  return (
    <DhqghnAdminGuard minRole="editor">
      {(actor) => <TheoryEditorWorkspace actorRole={actor.role} />}
    </DhqghnAdminGuard>
  )
}
