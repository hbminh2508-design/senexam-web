'use client'

import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Highlighter,
  Maximize2,
  Minimize2,
  StickyNote,
  Sparkles,
  CheckSquare,
  Trash2,
  ExternalLink,
  List,
  Scale,
  Search,
  AlertTriangle,
  Eye,
  EyeOff,
  Target,
} from 'lucide-react'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'
import TheoryMarkdownRenderer, { extractTocHeadings } from '@/components/dhqghn/TheoryMarkdownRenderer'
import LegalArticleDrawer from '@/components/dhqghn/LegalArticleDrawer'

export default function DhqghnLessonReaderPage() {
  const params = useParams()
  const subjectSlug = String(params?.['subject-slug'] || '')
  const lessonSlug = String(params?.['lesson-slug'] || '')

  const [subject, setSubject] = useState<any>(null)
  const [unit, setUnit] = useState<any>(null)
  const [article, setArticle] = useState<any>(null)
  const [sources, setSources] = useState<any[]>([])
  const [prevArticle, setPrevArticle] = useState<any>(null)
  const [nextArticle, setNextArticle] = useState<any>(null)
  const [isCompleted, setIsCompleted] = useState(false)
  const [isBookmarked, setIsBookmarked] = useState(false)
  const [highlights, setHighlights] = useState<any[]>([])
  const [noteContent, setNoteContent] = useState('')
  const [noteSavedMsg, setNoteSavedMsg] = useState('')
  const [fontScale, setFontScale] = useState<'sm' | 'base' | 'lg' | 'xl'>('base')
  const [focusMode, setFocusMode] = useState(false)
  const [selectedSnippet, setSelectedSnippet] = useState('')
  const [highlightColor, setHighlightColor] = useState<'yellow' | 'blue' | 'green' | 'pink'>('yellow')
  const [typedEditorialHighlights, setTypedEditorialHighlights] = useState<any[]>([])
  const [knowledgeUnits, setKnowledgeUnits] = useState<any[]>([])
  const [learningObjectives, setLearningObjectives] = useState<any[]>([])
  const [legalArticles, setLegalArticles] = useState<any[]>([])
  const [showEditorialCues, setShowEditorialCues] = useState(true)
  const [editorialFilter, setEditorialFilter] = useState<'all' | 'focus' | 'trap' | 'legal'>('all')
  const [lessonSearch, setLessonSearch] = useState('')
  const [activeCiteKey, setActiveCiteKey] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const contentRef = useRef<HTMLDivElement>(null)
  const restoredScrollRef = useRef(false)

  useEffect(() => {
    try {
      const savedFont = localStorage.getItem('sen_dhqghn_font_scale') as any
      if (['sm', 'base', 'lg', 'xl'].includes(savedFont)) setFontScale(savedFont)
    } catch {}
    const onFontEvt = (e: any) => {
      if (e?.detail) setFontScale(e.detail)
    }
    window.addEventListener('dhqghn-font-scale', onFontEvt)
    return () => window.removeEventListener('dhqghn-font-scale', onFontEvt)
  }, [])

  useEffect(() => {
    if (!subjectSlug || !lessonSlug) return
    setLoading(true)
    restoredScrollRef.current = false
    dhqghnFetch(`/api/dhqghn/subjects/${subjectSlug}/theory/${lessonSlug}`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.success) throw new Error(d.error || 'Không thể tải bài lý thuyết')
        setSubject(d.subject)
        setUnit(d.unit)
        setArticle(d.article)
        setSources(d.sources || [])
        setPrevArticle(d.prevArticle || null)
        setNextArticle(d.nextArticle || null)
        setIsCompleted(Boolean(d.progress?.is_completed))
        setIsBookmarked(Boolean(d.isBookmarked))
        setHighlights(d.highlights || [])
        setTypedEditorialHighlights(d.editorialHighlights || [])
        setKnowledgeUnits(d.knowledgeUnits || [])
        setLearningObjectives(d.learningObjectives || [])
        setLegalArticles(d.legalArticles || [])
        setNoteContent(d.note?.content || '')

        const savedScroll = d.progress?.last_position_json?.scrollY
        if (typeof savedScroll === 'number' && savedScroll > 80 && !restoredScrollRef.current) {
          restoredScrollRef.current = true
          setTimeout(() => {
            window.scrollTo({ top: savedScroll, behavior: 'smooth' })
          }, 180)
        }
      })
      .catch((e: any) => setError(e?.message || 'Lỗi tải bài lý thuyết'))
      .finally(() => setLoading(false))
  }, [subjectSlug, lessonSlug])

  // Save reading scroll position periodically
  useEffect(() => {
    if (!article?.id || !subject?.id) return
    const timer = window.setTimeout(() => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      const pct = Math.min(100, Math.round((window.scrollY / maxScroll) * 100))
      dhqghnFetch('/api/dhqghn/me/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectId: subject.id,
          articleId: article.id,
          scrollPercent: pct,
          lastPositionJson: { scrollY: Math.round(window.scrollY) },
        }),
      }).catch(() => {})
    }, 1500)
    return () => window.clearTimeout(timer)
  }, [article?.id, subject?.id])

  const toc = useMemo(() => extractTocHeadings(article?.content_md || ''), [article?.content_md])

  const handleToggleCompleted = async () => {
    if (!article || !subject) return
    const next = !isCompleted
    setIsCompleted(next)
    await dhqghnFetch('/api/dhqghn/me/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subjectId: subject.id,
        articleId: article.id,
        isCompleted: next,
        scrollPercent: 100,
      }),
    })
  }

  const handleToggleBookmark = async () => {
    if (!article || !subject) return
    const next = !isBookmarked
    setIsBookmarked(next)
    if (next) {
      await dhqghnFetch('/api/dhqghn/me/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemType: 'article',
          itemId: article.id,
          subjectId: subject.id,
        }),
      })
    } else {
      await dhqghnFetch(`/api/dhqghn/me/bookmarks?itemType=article&itemId=${article.id}`, {
        method: 'DELETE',
      })
    }
  }

  const handleMouseUpSelection = () => {
    const sel = window.getSelection()?.toString().trim() || ''
    if (sel.length >= 3 && sel.length <= 800) {
      setSelectedSnippet(sel)
    }
  }

  const handleSaveHighlight = async () => {
    if (!article || !selectedSnippet) return
    const res = await dhqghnFetch('/api/dhqghn/me/highlights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        articleId: article.id,
        selectedText: selectedSnippet,
        color: highlightColor,
      }),
    })
    const d = await res.json().catch(() => ({}))
    if (d.success && d.highlight) {
      setHighlights((prev) => [...prev, d.highlight])
      setSelectedSnippet('')
      window.getSelection()?.removeAllRanges()
    }
  }

  const handleDeleteHighlight = async (id: string) => {
    setHighlights((prev) => prev.filter((h) => h.id !== id))
    await dhqghnFetch(`/api/dhqghn/me/highlights?id=${id}`, { method: 'DELETE' })
  }

  const saveNote = useCallback(
    async (text: string) => {
      if (!article) return
      const res = await dhqghnFetch('/api/dhqghn/me/notes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleId: article.id, content: text }),
      })
      if (res.ok) {
        setNoteSavedMsg('Đã lưu ghi chú')
        setTimeout(() => setNoteSavedMsg(''), 2000)
      }
    },
    [article]
  )

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="h-20 animate-pulse rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
        <div className="h-96 animate-pulse rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
      </div>
    )
  }

  if (error || !article || !subject) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 p-6 text-center">
        <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">{error || 'Không tìm thấy bài viết'}</p>
        <Link href={`/dhqghn-dashboard/theory/${subjectSlug}`} className="mt-3 inline-block text-xs font-semibold text-blue-600 hover:underline">
          Quay lại danh sách bài học
        </Link>
      </div>
    )
  }

  const editorialHighlights = Array.isArray(article.editorial_highlights) ? article.editorial_highlights : []

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Breadcrumb & Reader Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Link href="/dhqghn-dashboard" className="hover:underline">Tổng quan</Link>
          <span>/</span>
          <Link href={`/dhqghn-dashboard/theory/${subject.slug}`} className="hover:underline">{subject.short_name}</Link>
          {unit && (
            <>
              <span>/</span>
              <span>{unit.title}</span>
            </>
          )}
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            {article.title}
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            {/* Font Size Control */}
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5 text-xs">
              {(['sm', 'base', 'lg', 'xl'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontScale(sz)}
                  className={`rounded-md px-2 py-1 font-medium uppercase ${
                    fontScale === sz
                      ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {sz === 'sm' ? 'A-' : sz === 'base' ? 'A' : sz === 'lg' ? 'A+' : 'A++'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setFocusMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                focusMode
                  ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {focusMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              <span>Đọc tập trung</span>
            </button>

            <button
              type="button"
              onClick={() => setShowEditorialCues((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                showEditorialCues
                  ? 'border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {showEditorialCues ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span>Highlight trọng tâm</span>
            </button>

            <Link
              href={`/dhqghn-dashboard/theory/${subject.slug}/legal-library`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
            >
              <Scale className="h-3.5 w-3.5" />
              <span>Thư viện luật</span>
            </Link>

            <button
              type="button"
              onClick={handleToggleBookmark}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                isBookmarked
                  ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
              <span>{isBookmarked ? 'Đã lưu' : 'Lưu bài'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleCompleted}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                isCompleted
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{isCompleted ? 'Đã đọc xong' : 'Đánh dấu đã đọc'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Reader Grid */}
      <div className={`grid grid-cols-1 gap-6 ${focusMode ? '' : 'lg:grid-cols-[1fr_300px]'}`}>
        {/* Article Body */}
        <div className="space-y-5 min-w-0">
          {/* Selected Text Highlight Bar */}
          {selectedSnippet && (
            <div className="sticky top-20 z-30 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/90 px-4 py-2.5 shadow-md">
              <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 min-w-0">
                <Highlighter className="h-4 w-4 text-blue-600 shrink-0" />
                <span className="truncate max-w-md font-medium">“{selectedSnippet}”</span>
              </div>
              <div className="flex items-center gap-2">
                {(['yellow', 'blue', 'green', 'pink'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Chọn màu ${c}`}
                    onClick={() => setHighlightColor(c)}
                    className={`h-5 w-5 rounded-full border-2 ${
                      highlightColor === c ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'
                    } ${
                      c === 'yellow'
                        ? 'bg-amber-300'
                        : c === 'blue'
                        ? 'bg-sky-300'
                        : c === 'green'
                        ? 'bg-emerald-300'
                        : 'bg-rose-300'
                    }`}
                  />
                ))}
                <button
                  type="button"
                  onClick={handleSaveHighlight}
                  className="rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1 text-xs font-semibold text-white"
                >
                  Lưu highlight cá nhân
                </button>
              </div>
            </div>
          )}

          {/* In-lesson Quick Search */}
          <div className="flex flex-col gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                value={lessonSearch}
                onChange={(e) => setLessonSearch(e.target.value)}
                placeholder="Tìm nhanh từ khóa trong bài học này (vd: Điều 98, Quốc hội, hành vi pháp lý)..."
                className="h-8 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-8 pr-3 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
            {lessonSearch.trim() && (
              <span className="text-[11px] text-slate-500 shrink-0">
                Khớp{' '}
                <strong>
                  {
                    (article.content_md || '')
                      .split(/\n+/)
                      .filter((line: string) => line.toLowerCase().includes(lessonSearch.trim().toLowerCase()))
                      .length
                  }
                </strong>{' '}
                đoạn trong bài
              </span>
            )}
          </div>

          {/* Search Snippet Quick Jump */}
          {lessonSearch.trim().length >= 2 && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 dark:border-blue-900 dark:bg-blue-950/20 p-3.5 space-y-1.5 max-h-48 overflow-y-auto text-xs">
              <div className="font-bold text-blue-700 dark:text-blue-300">Đoạn khớp từ khóa “{lessonSearch.trim()}”:</div>
              {(article.content_md || '')
                .split(/\n+/)
                .filter((line: string) => line.trim() && line.toLowerCase().includes(lessonSearch.trim().toLowerCase()))
                .slice(0, 6)
                .map((line: string, i: number) => (
                  <p key={i} className="text-slate-700 dark:text-slate-200 border-l-2 border-blue-400 pl-2.5">
                    {line.replace(/^#+\s*/, '')}
                  </p>
                ))}
            </div>
          )}

          {/* Typed 3-Color Editorial Highlights (Separate from Personal Highlights) */}
          {showEditorialCues && (typedEditorialHighlights.length > 0 || editorialHighlights.length > 0) && (
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  <span>Hệ thống trọng tâm biên tập (Vàng: Trọng tâm · Đỏ nhạt: Dễ nhầm · Xanh: Căn cứ luật)</span>
                </div>
                <div className="flex items-center gap-1 text-[11px]">
                  {[
                    { id: 'all', label: 'Tất cả' },
                    { id: 'focus', label: 'Trọng tâm' },
                    { id: 'trap', label: 'Dễ nhầm' },
                    { id: 'legal', label: 'Căn cứ luật' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setEditorialFilter(f.id as any)}
                      className={`rounded-md px-2 py-0.5 font-semibold ${
                        editorialFilter === f.id
                          ? 'bg-slate-900 text-white dark:bg-blue-600'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 text-xs">
                {typedEditorialHighlights
                  .filter((h) => editorialFilter === 'all' || h.highlight_type === editorialFilter)
                  .map((h: any) => {
                    const palette =
                      h.highlight_type === 'trap'
                        ? 'border-rose-200 bg-rose-50/70 text-rose-950 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-100'
                        : h.highlight_type === 'legal'
                        ? 'border-sky-200 bg-sky-50/70 text-sky-950 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-100'
                        : 'border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100'
                    const badge =
                      h.highlight_type === 'trap' ? 'Dễ nhầm lẫn' : h.highlight_type === 'legal' ? 'Căn cứ luật' : 'Trọng tâm'
                    return (
                      <div key={h.id} className={`rounded-lg border p-2.5 space-y-1 ${palette}`}>
                        <div className="flex flex-wrap items-center gap-2 font-bold">
                          <span>[{badge}]</span>
                          {h.evidence_label && <span className="opacity-75">• {h.evidence_label}</span>}
                        </div>
                        <p>{h.excerpt}</p>
                        {h.reason && <p className="opacity-80 italic">{h.reason}</p>}
                      </div>
                    )
                  })}

                {typedEditorialHighlights.length === 0 &&
                  editorialHighlights.map((item: any, idx: number) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100"
                    >
                      {typeof item === 'string' ? item : item?.text || ''}
                    </div>
                  ))}
              </div>
            </section>
          )}

          {/* Markdown Content */}
          <article
            ref={contentRef}
            onMouseUp={handleMouseUpSelection}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8"
          >
            <TheoryMarkdownRenderer
              content={article.content_md || ''}
              fontScale={fontScale}
              onOpenLegalCite={(key) => setActiveCiteKey(key)}
            />
          </article>

          {/* Referenced Legal Articles Quick Access */}
          {legalArticles.length > 0 && (
            <section className="rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50/40 dark:bg-sky-950/20 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">
                  <Scale className="h-4 w-4" />
                  <span>Căn cứ pháp luật liên quan trong bài ({legalArticles.length})</span>
                </h2>
                <Link
                  href={`/dhqghn-dashboard/theory/${subject.slug}/legal-library`}
                  className="text-xs font-semibold text-sky-700 hover:underline dark:text-sky-300"
                >
                  Mở toàn bộ Thư viện luật
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {legalArticles.map((art: any) => (
                  <button
                    key={art.id || art.cite_key}
                    type="button"
                    onClick={() => setActiveCiteKey(art.cite_key)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-50 dark:border-sky-800 dark:bg-slate-900 dark:text-sky-200"
                  >
                    <span className="font-bold">{art.article_number}</span>
                    {art.article_title && <span className="max-w-[200px] truncate opacity-80">— {art.article_title}</span>}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* End-of-lesson Mastery Checklist & Matrix Practice CTA */}
          {(knowledgeUnits.length > 0 || learningObjectives.length > 0) && (
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <Target className="h-4 w-4 text-blue-600" />
                    <span>Checklist Làm chủ kiến thức cuối bài</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Theo dõi từng đơn vị kiến thức và mục tiêu chuẩn đầu ra của bài học này.
                  </p>
                </div>
                {subject.enable_exercise && (
                  <Link
                    href={`/dhqghn-dashboard/exercise/${subject.slug}/${article.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white shrink-0"
                  >
                    <CheckSquare className="h-3.5 w-3.5" />
                    <span>Kiểm tra tổng hợp theo ma trận bài này</span>
                  </Link>
                )}
              </div>

              {learningObjectives.length > 0 && (
                <div className="space-y-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 p-3 text-xs">
                  <div className="font-bold text-slate-700 dark:text-slate-200">Mục tiêu cần đạt:</div>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                    {learningObjectives.map((obj: any) => (
                      <li key={obj.id}>
                        {obj.bloom_level ? <span className="font-semibold">[{obj.bloom_level}] </span> : null}
                        {obj.title || obj.statement}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {knowledgeUnits.length > 0 && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {knowledgeUnits.map((ku: any) => {
                    const st = ku.mastery?.status || 'not_started'
                    const badgeCls =
                      st === 'mastered'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : st === 'needs_review' || st === 'due_review'
                        ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300'
                        : st === 'untested'
                        ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300'
                        : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    const badgeTxt =
                      st === 'mastered'
                        ? 'Đã vững'
                        : st === 'due_review'
                        ? 'Đến hạn SRS'
                        : st === 'needs_review'
                        ? 'Cần ôn lại'
                        : st === 'untested'
                        ? 'Chưa làm bài'
                        : 'Chưa kiểm tra'
                    return (
                      <div key={ku.id} className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 dark:text-white">{ku.title}</div>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                            {ku.is_trap_prone && (
                              <span className="inline-flex items-center gap-0.5 text-rose-600 font-medium">
                                <AlertTriangle className="h-3 w-3" /> Dễ nhầm
                              </span>
                            )}
                            {ku.mastery?.attempts_count > 0 && (
                              <span>
                                Đúng {ku.mastery.correct_count}/{ku.mastery.attempts_count} ({ku.mastery.mastery_score}%)
                              </span>
                            )}
                          </div>
                        </div>
                        <span className={`shrink-0 rounded border px-2 py-0.5 text-[10px] font-semibold ${badgeCls}`}>
                          {badgeTxt}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          )}

          {/* Sources */}
          {sources.length > 0 && (
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2.5">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Nguồn tài liệu tham khảo</h2>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                {sources.map((src) => (
                  <li key={src.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2 last:border-none last:pb-0">
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-100">{src.title}</span>
                      {src.author_or_org && <span> — {src.author_or_org}</span>}
                      {src.published_year && <span> ({src.published_year})</span>}
                    </div>
                    {src.url_or_file && (
                      <a
                        href={src.url_or_file}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                      >
                        Mở nguồn <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Lesson Footer Navigation */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              {prevArticle ? (
                <Link
                  href={`/dhqghn-dashboard/theory/${subject.slug}/${prevArticle.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Bài trước</span>
                </Link>
              ) : (
                <span />
              )}

              {nextArticle && (
                <Link
                  href={`/dhqghn-dashboard/theory/${subject.slug}/${nextArticle.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                >
                  <span>Bài tiếp theo</span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              )}
            </div>

            {subject.enable_exercise && (
              <Link
                href={`/dhqghn-dashboard/exercise/${subject.slug}/${article.slug}`}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white"
              >
                <CheckSquare className="h-4 w-4" />
                <span>Luyện tập nội dung bài này</span>
              </Link>
            )}
          </div>
        </div>

        {/* Right Study Companion Sidebar (Hidden in Focus Mode) */}
        {!focusMode && (
          <aside className="space-y-4">
            {/* Auto TOC */}
            {toc.length > 0 && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  <List className="h-3.5 w-3.5 text-blue-600" />
                  <span>Mục lục</span>
                </div>
                <nav className="space-y-1 text-xs">
                  {toc.map((h, i) => (
                    <a
                      key={`${h.id}-${i}`}
                      href={`#${h.id}`}
                      className={`block rounded py-1 text-slate-600 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 ${
                        h.level === 3 ? 'pl-3' : 'font-medium'
                      }`}
                    >
                      {h.text}
                    </a>
                  ))}
                </nav>
              </div>
            )}

            {/* Personal Highlights (Separate from Editorial) */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  <Highlighter className="h-3.5 w-3.5 text-amber-500" />
                  <span>Highlight cá nhân</span>
                </div>
                <span className="text-[11px] text-slate-400">{highlights.length}</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Bôi đen đoạn văn bản trong bài để lưu highlight riêng cho tài khoản của bạn.
              </p>
              {highlights.length > 0 && (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {highlights.map((h) => (
                    <div
                      key={h.id}
                      className="flex items-start justify-between gap-2 rounded-lg border border-slate-100 dark:border-slate-800 bg-amber-50/70 dark:bg-amber-950/20 p-2 text-xs text-slate-700 dark:text-slate-200"
                    >
                      <span className="line-clamp-3">“{h.selected_text}”</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteHighlight(h.id)}
                        aria-label="Xóa highlight"
                        className="text-slate-400 hover:text-rose-600 shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Personal Notes */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  <StickyNote className="h-3.5 w-3.5 text-blue-600" />
                  <span>Ghi chú cá nhân</span>
                </div>
                {noteSavedMsg && <span className="text-[11px] text-blue-600">{noteSavedMsg}</span>}
              </div>
              <textarea
                rows={5}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Ghi chú riêng cho bài học này (lưu theo tài khoản)..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 text-xs text-slate-800 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => saveNote(noteContent)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Lưu ghi chú
              </button>
            </div>
          </aside>
        )}
      </div>

      <LegalArticleDrawer citeKey={activeCiteKey} onClose={() => setActiveCiteKey(null)} />
    </div>
  )
}
