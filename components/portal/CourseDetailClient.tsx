'use client'

import Link from 'next/link'
import dynamic from 'next/dynamic'
import React, { useEffect, useMemo, useState } from 'react'
import {
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Folder,
  FolderOpen,
  Headphones,
  Loader2,
  MessageSquare,
  PlayCircle,
  Printer,
  Search,
  Send,
  Users,
  X,
} from 'lucide-react'
import PortalAccessGuard from '@/components/portal/PortalAccessGuard'
import PortalShell from '@/components/portal/PortalShell'
import CourseWorkspaceShell from '@/components/portal/CourseWorkspaceShell'
import { portalFetch, portalGetCached, portalIsFresh } from '@/components/portal/portalClient'
import {
  computeWeightedGrade,
  getGradeSourceLabel,
  getPortalEmbedUrl,
  isPortalAudioMaterial,
  sanitizePortalUrl,
} from '@/lib/portalUtils'

const FepnAudioLectureViewer = dynamic(() => import('@/components/FepnAudioLectureViewer'), {
  ssr: false,
})

export type CourseSectionTab =
  | 'home'
  | 'modules'
  | 'announcements'
  | 'assignments'
  | 'discussions'
  | 'grades'
  | 'people'
  | 'files'
  | 'syllabus'
  | 'quizzes'

function itemIcon(type: string) {
  switch (type) {
    case 'video':
      return <PlayCircle className="h-4 w-4 text-sky-600 shrink-0" />
    case 'audio':
      return <Headphones className="h-4 w-4 text-purple-600 shrink-0" />
    case 'quiz':
    case 'exam':
      return <Award className="h-4 w-4 text-[#166534] shrink-0" />
    case 'pdf':
    case 'slide':
    case 'doc':
    case 'assignment':
      return <FileText className="h-4 w-4 text-amber-600 shrink-0" />
    default:
      return <BookOpen className="h-4 w-4 text-[#166534] shrink-0" />
  }
}

export default function CourseDetailClient({
  courseId,
  tab,
}: {
  courseId: string
  tab: CourseSectionTab
}) {
  const courseUrl = `/api/portal/courses/${encodeURIComponent(courseId)}`
  const filesUrl = `/api/portal/courses/${encodeURIComponent(courseId)}/files`
  const gradesUrl = `/api/portal/courses/${encodeURIComponent(courseId)}/grades`
  const discussionsUrl = `/api/portal/courses/${encodeURIComponent(courseId)}/discussions`

  const initialCourse = portalGetCached<any>(courseUrl)
  const [loading, setLoading] = useState(!initialCourse)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<any>(initialCourse)

  // Modules state
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {}
    for (const m of initialCourse?.modules || []) init[m.id] = true
    return init
  })
  const [moduleSearch, setModuleSearch] = useState('')
  const [activePreviewItem, setActivePreviewItem] = useState<any | null>(null)
  const [pdfMode, setPdfMode] = useState<'native' | 'gdocs'>('native')

  // Files state
  const initialFiles = portalGetCached<any>(filesUrl)
  const [filesData, setFilesData] = useState<{ folders: any[]; files: any[] }>({
    folders: initialFiles?.folders || [],
    files: initialFiles?.files || [],
  })
  const [selectedFolder, setSelectedFolder] = useState<string>('all')
  const [fileQuery, setFileQuery] = useState('')
  const [fileSort, setFileSort] = useState<'name' | 'date'>('name')
  const [previewFile, setPreviewFile] = useState<any | null>(null)

  // Grades state (with What-if Grades)
  const [gradesData, setGradesData] = useState<any>(() => portalGetCached<any>(gradesUrl))
  const [whatIfScores, setWhatIfScores] = useState<Record<string, string>>({})

  // Discussions state
  const [threads, setThreads] = useState<any[]>(() => portalGetCached<any>(discussionsUrl)?.threads || [])
  const [newTitle, setNewTitle] = useState('')
  const [newBody, setNewBody] = useState('')
  const [posting, setPosting] = useState(false)

  const loadCourse = async (force = false) => {
    const cached = portalGetCached<any>(courseUrl)
    if (cached) {
      setData(cached)
      setLoading(false)
      if (!force && portalIsFresh(courseUrl, 30_000)) return
    } else {
      setLoading(true)
    }
    setError(null)
    const res = await portalFetch(courseUrl)
    if (!res.ok || !res.data) {
      if (!cached) setError(res.error || 'Không thể tải thông tin môn học.')
    } else {
      setData(res.data)
      setExpanded((prev) => {
        if (Object.keys(prev).length > 0) return prev
        const init: Record<string, boolean> = {}
        for (const m of res.data.modules || []) init[m.id] = true
        return init
      })
    }
    setLoading(false)
  }

  useEffect(() => {
    void loadCourse(false)
  }, [courseId])

  useEffect(() => {
    if (tab === 'files') {
      const cached = portalGetCached<any>(filesUrl)
      if (cached) setFilesData({ folders: cached.folders || [], files: cached.files || [] })
      if (!portalIsFresh(filesUrl, 30_000)) {
        portalFetch(filesUrl).then((res) => {
          if (res.ok && res.data) setFilesData({ folders: res.data.folders || [], files: res.data.files || [] })
        })
      }
    } else if (tab === 'grades') {
      const cached = portalGetCached<any>(gradesUrl)
      if (cached) setGradesData(cached)
      if (!portalIsFresh(gradesUrl, 30_000)) {
        portalFetch(gradesUrl).then((res) => {
          if (res.ok && res.data) setGradesData(res.data)
        })
      }
    } else if (tab === 'discussions') {
      const cached = portalGetCached<any>(discussionsUrl)
      if (cached) setThreads(cached.threads || [])
      if (!portalIsFresh(discussionsUrl, 30_000)) {
        portalFetch(discussionsUrl).then((res) => {
          if (res.ok && res.data) setThreads(res.data.threads || [])
        })
      }
    }
  }, [courseId, tab])

  const toggleItemCompleted = async (itemId: string, nextVal: boolean) => {
    setData((prev: any) => {
      if (!prev) return prev
      return {
        ...prev,
        modules: (prev.modules || []).map((m: any) => ({
          ...m,
          items: (m.items || []).map((it: any) =>
            it.id === itemId ? { ...it, is_completed: nextVal } : it
          ),
        })),
      }
    })
    await portalFetch('/api/portal/progress', {
      method: 'POST',
      body: JSON.stringify({ courseId, itemId, isCompleted: nextVal }),
    })
  }

  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim() || !newBody.trim()) return
    setPosting(true)
    const res = await portalFetch(`/api/portal/courses/${encodeURIComponent(courseId)}/discussions`, {
      method: 'POST',
      body: JSON.stringify({ title: newTitle.trim(), body: newBody.trim() }),
    })
    setPosting(false)
    if (res.ok) {
      setNewTitle('')
      setNewBody('')
      const refreshed = await portalFetch(`/api/portal/courses/${encodeURIComponent(courseId)}/discussions`)
      if (refreshed.ok && refreshed.data) setThreads(refreshed.data.threads || [])
    }
  }

  const computedWhatIfSummary = useMemo(() => {
    if (!gradesData) return null
    const rows = (gradesData.rows || []).map((r: any) => {
      const rawOverride = whatIfScores[r.id]
      const parsed = rawOverride !== undefined && rawOverride.trim() !== '' ? Number(rawOverride) : null
      if (parsed !== null && Number.isFinite(parsed)) {
        return {
          id: r.id,
          categoryId: r.categoryId,
          score: parsed,
          maxScore: r.maxScore || 10,
          isGraded: true,
          sourceType: 'what_if' as const,
        }
      }
      return {
        id: r.id,
        categoryId: r.categoryId,
        score: r.score,
        maxScore: r.maxScore || 10,
        isGraded: r.status === 'completed' && r.score !== null,
        sourceType: r.sourceType,
      }
    })
    return computeWeightedGrade(
      rows,
      (gradesData.categories || []).map((c: any) => ({
        id: c.id,
        name: c.name,
        weight: Number(c.weight || 0),
      }))
    )
  }, [gradesData, whatIfScores])

  const exportGradesCsv = () => {
    if (!gradesData?.rows?.length) return
    const lines = [
      ['Ten bai kiem tra', 'Nguon diem', 'Trang thai', 'Diem', 'Toi da', 'Ngay lam'].join(','),
      ...gradesData.rows.map((r: any) =>
        [
          `"${String(r.title || '').replace(/"/g, '""')}"`,
          `"${getGradeSourceLabel(r.sourceType).label}"`,
          r.status === 'completed' ? 'Hoan thanh' : 'Chua lam',
          r.score ?? '',
          r.maxScore ?? 10,
          r.submittedAt ? `"${new Date(r.submittedAt).toLocaleString('vi-VN')}"` : '',
        ].join(',')
      ),
    ]
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `bang-diem-${courseId}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <PortalAccessGuard>
      {(ctx) => (
        <PortalShell
          actor={ctx.actor}
          utilities={ctx.utilities}
          unreadCount={ctx.announcements.length}
        >
          {loading ? (
            <div className="flex items-center justify-center py-16 text-[#166534]">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : error || !data?.course ? (
            <div className="rounded-xl border border-[#E2E8E4] bg-white p-8 text-center">
              <p className="text-sm font-semibold text-[#DC2626]">{error || 'Không tìm thấy môn học.'}</p>
              <Link href="/portal/courses" className="mt-3 inline-block text-xs font-semibold text-[#166534] hover:underline">
                ← Quay lại danh sách môn học
              </Link>
            </div>
          ) : (
            <CourseWorkspaceShell course={data.course}>
              {/* ── HOME / MODULES ─────────────────────────────────────────── */}
              {(tab === 'home' || tab === 'modules') && (() => {
                const modules = data.modules || []
                const q = moduleSearch.trim().toLowerCase()
                const totalItems = modules.reduce((sum: number, m: any) => sum + (m.items?.length || 0), 0)
                const doneItems = modules.reduce(
                  (sum: number, m: any) => sum + (m.items || []).filter((it: any) => it.is_completed).length,
                  0
                )
                const pct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0

                return (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E2E8E4] pb-3">
                      <div>
                        <h2 className="text-base font-bold text-[#14532D]">
                          {tab === 'home' ? 'Tổng quan học phần & Nội dung' : 'Các học phần'}
                        </h2>
                        <p className="text-xs text-[#64748B]">
                          Hoàn thành {doneItems}/{totalItems} mục ({pct}%)
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B]" />
                          <input
                            value={moduleSearch}
                            onChange={(e) => setModuleSearch(e.target.value)}
                            placeholder="Tìm bài học..."
                            className="rounded-lg border border-[#E2E8E4] bg-[#F4F7F5] py-1 pl-8 pr-2.5 text-xs focus:border-[#166534] focus:bg-white focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const next: Record<string, boolean> = {}
                            modules.forEach((m: any) => (next[m.id] = true))
                            setExpanded(next)
                          }}
                          className="rounded-lg border border-[#E2E8E4] px-2.5 py-1 text-xs font-medium hover:bg-[#F4F7F5]"
                        >
                          Mở tất cả
                        </button>
                        <button
                          type="button"
                          onClick={() => setExpanded({})}
                          className="rounded-lg border border-[#E2E8E4] px-2.5 py-1 text-xs font-medium hover:bg-[#F4F7F5]"
                        >
                          Thu gọn
                        </button>
                      </div>
                    </div>

                    {modules.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-[#E2E8E4] p-8 text-center text-sm text-[#64748B]">
                        Chưa có chương hoặc học liệu nào được thêm vào môn học này.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {modules.map((mod: any) => {
                          const isOpen = expanded[mod.id] !== false
                          const items = (mod.items || []).filter(
                            (it: any) => !q || String(it.title || '').toLowerCase().includes(q)
                          )
                          if (q && items.length === 0) return null
                          return (
                            <div key={mod.id} className="rounded-lg border border-[#E2E8E4] overflow-hidden">
                              <button
                                type="button"
                                onClick={() => setExpanded((prev) => ({ ...prev, [mod.id]: !isOpen }))}
                                className="flex w-full items-center justify-between bg-[#F4F7F5] px-4 py-2.5 text-left hover:bg-[#DCFCE7]/40"
                              >
                                <div className="flex items-center gap-2 font-bold text-sm text-[#1F2937]">
                                  {isOpen ? <ChevronDown className="h-4 w-4 text-[#166534]" /> : <ChevronRight className="h-4 w-4 text-[#64748B]" />}
                                  <span>{mod.title}</span>
                                </div>
                                <span className="text-[11px] text-[#64748B]">{items.length} mục</span>
                              </button>
                              {isOpen && (
                                <ul className="divide-y divide-[#E2E8E4] bg-white">
                                  {items.map((it: any) => {
                                    const safeHref = sanitizePortalUrl(it.link_url)
                                    const isExternal = /^https?:\/\//.test(safeHref)
                                    return (
                                      <li key={it.id} className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#F4F7F5]/60">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                          <button
                                            type="button"
                                            onClick={() => toggleItemCompleted(it.id, !it.is_completed)}
                                            aria-label="Đánh dấu đã học"
                                            className="shrink-0 text-[#166534]"
                                          >
                                            {it.is_completed ? (
                                              <CheckCircle2 className="h-4 w-4" />
                                            ) : (
                                              <Circle className="h-4 w-4 text-[#64748B]" />
                                            )}
                                          </button>
                                          {itemIcon(it.item_type)}
                                          {safeHref ? (
                                            isExternal ? (
                                              <button
                                                type="button"
                                                onClick={() => setActivePreviewItem(it)}
                                                className="truncate text-left text-sm font-medium text-[#1F2937] hover:text-[#166534] inline-flex items-center gap-1.5"
                                              >
                                                <span className="truncate">{it.title}</span>
                                              </button>
                                            ) : (
                                              <Link href={safeHref} className="truncate text-sm font-medium text-[#1F2937] hover:text-[#166534]">
                                                {it.title}
                                              </Link>
                                            )
                                          ) : (
                                            <span className="truncate text-sm font-medium text-[#1F2937]">{it.title}</span>
                                          )}
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                          {safeHref && isExternal && (
                                            <>
                                              <button
                                                type="button"
                                                onClick={() => setActivePreviewItem(it)}
                                                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8E4] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#166534] hover:bg-[#DCFCE7]"
                                              >
                                                <Eye className="h-3 w-3" /> Xem
                                              </button>
                                              <a
                                                href={safeHref}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                title="Mở liên kết gốc"
                                                className="rounded-md border border-[#E2E8E4] p-1 text-[#64748B] hover:text-[#166534] hover:bg-[#F4F7F5]"
                                              >
                                                <ExternalLink className="h-3 w-3" />
                                              </a>
                                            </>
                                          )}
                                          <span className="rounded bg-[#F4F7F5] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#64748B]">
                                            {it.item_type}
                                          </span>
                                        </div>
                                      </li>
                                    )
                                  })}
                                </ul>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}

                    {/* Native Inline Resource Viewer (Drive / YouTube / PDF / Audio) */}
                    {activePreviewItem && (
                      <div className="rounded-xl border border-[#166534]/30 bg-[#F4F7F5] p-3.5 space-y-2.5 shadow-sm">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#14532D]">{activePreviewItem.title}</p>
                            {activePreviewItem.description && (
                              <p className="truncate text-xs text-[#64748B]">{activePreviewItem.description}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {!isPortalAudioMaterial(activePreviewItem) && (
                              <button
                                type="button"
                                onClick={() => setPdfMode((m) => (m === 'native' ? 'gdocs' : 'native'))}
                                className="rounded-lg border border-[#E2E8E4] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2937] hover:bg-[#F4F7F5]"
                                title="Đổi trình xem nếu PDF không hiển thị"
                              >
                                {pdfMode === 'native' ? 'Thử Google Viewer' : 'Xem trực tiếp'}
                              </button>
                            )}
                            {sanitizePortalUrl(activePreviewItem.link_url) && (
                              <a
                                href={sanitizePortalUrl(activePreviewItem.link_url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8E4] bg-white px-2.5 py-1 text-xs font-semibold text-[#166534] hover:bg-[#DCFCE7]"
                              >
                                Mở tab mới <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => setActivePreviewItem(null)}
                              className="rounded-lg border border-[#E2E8E4] bg-white p-1 text-[#64748B] hover:text-[#1F2937]"
                              aria-label="Đóng trình xem"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                        {isPortalAudioMaterial(activePreviewItem) ? (
                          <div className="rounded-lg border border-[#E2E8E4] bg-white p-3">
                            <FepnAudioLectureViewer
                              material={{
                                id: String(activePreviewItem.id),
                                title: activePreviewItem.title,
                                file_url: sanitizePortalUrl(activePreviewItem.link_url),
                                description: activePreviewItem.description || '',
                                extra_info: activePreviewItem.extra_info || '',
                                created_at: activePreviewItem.created_at,
                              }}
                              isAdmin={ctx.actor.isAdmin}
                            />
                          </div>
                        ) : (
                          <iframe
                            key={`${activePreviewItem.id}-${pdfMode}`}
                            src={getPortalEmbedUrl(activePreviewItem.link_url, activePreviewItem.file_type, pdfMode)}
                            title={activePreviewItem.title}
                            allow="autoplay; fullscreen"
                            className="h-[580px] w-full rounded-lg border border-[#E2E8E4] bg-white"
                          />
                        )}
                      </div>
                    )}
                  </div>
                )
              })()}

              {/* ── ANNOUNCEMENTS ──────────────────────────────────────────── */}
              {tab === 'announcements' && (
                <div className="space-y-3">
                  <h2 className="text-base font-bold text-[#14532D] flex items-center gap-2">
                    <Bell className="h-4 w-4" /> Thông báo chung
                  </h2>
                  {(data.announcements || []).length === 0 ? (
                    <p className="text-sm text-[#64748B] py-6">Chưa có thông báo nào cho môn học này.</p>
                  ) : (
                    data.announcements.map((a: any) => (
                      <article key={a.id} className="rounded-lg border border-[#E2E8E4] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-[#1F2937]">{a.title}</h3>
                          <span className="text-[11px] text-[#64748B]">
                            {new Date(a.published_at || a.created_at).toLocaleString('vi-VN')}
                          </span>
                        </div>
                        <p className="mt-2 whitespace-pre-line text-sm text-[#64748B]">{a.body}</p>
                      </article>
                    ))
                  )}
                </div>
              )}

              {/* ── ASSIGNMENTS ────────────────────────────────────────────── */}
              {tab === 'assignments' && (
                <div className="space-y-3">
                  <h2 className="text-base font-bold text-[#14532D]">Bài tập</h2>
                  {(data.assignments || []).length === 0 ? (
                    <p className="text-sm text-[#64748B] py-6">Chưa có bài tập nào được giao trong môn học này.</p>
                  ) : (
                    <ul className="divide-y divide-[#E2E8E4] rounded-lg border border-[#E2E8E4]">
                      {data.assignments.map((a: any) => (
                        <li key={a.id} className="p-3.5 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-[#1F2937]">{a.title}</p>
                            {a.description && <p className="text-xs text-[#64748B] mt-0.5">{a.description}</p>}
                          </div>
                          <div className="text-right text-xs text-[#64748B] shrink-0">
                            {a.due_at ? `Hạn: ${new Date(a.due_at).toLocaleDateString('vi-VN')}` : 'Không giới hạn'}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* ── DISCUSSIONS ────────────────────────────────────────────── */}
              {tab === 'discussions' && (
                <div className="space-y-4">
                  <h2 className="text-base font-bold text-[#14532D] flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" /> Thảo luận môn học
                  </h2>
                  <form onSubmit={handleCreateThread} className="rounded-lg border border-[#E2E8E4] bg-[#F4F7F5] p-3 space-y-2">
                    <input
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Tiêu đề chủ đề thảo luận..."
                      className="w-full rounded-lg border border-[#E2E8E4] bg-white px-3 py-1.5 text-sm focus:border-[#166534] focus:outline-none"
                    />
                    <textarea
                      value={newBody}
                      onChange={(e) => setNewBody(e.target.value)}
                      rows={2}
                      placeholder="Đặt câu hỏi hoặc chia sẻ ghi chú học tập..."
                      className="w-full rounded-lg border border-[#E2E8E4] bg-white px-3 py-1.5 text-sm focus:border-[#166534] focus:outline-none"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={posting}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#166534] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#14532D] disabled:opacity-60"
                      >
                        <Send className="h-3.5 w-3.5" /> Đăng thảo luận
                      </button>
                    </div>
                  </form>
                  {threads.length === 0 ? (
                    <p className="text-sm text-[#64748B] py-4">Chưa có chủ đề thảo luận nào.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {threads.map((t: any) => (
                        <article key={t.id} className="rounded-lg border border-[#E2E8E4] p-3.5">
                          <div className="flex items-center justify-between text-xs text-[#64748B]">
                            <span className="font-semibold text-[#1F2937]">{t.authorName}</span>
                            <span>{new Date(t.created_at).toLocaleString('vi-VN')}</span>
                          </div>
                          {t.title && <h3 className="mt-1 text-sm font-bold text-[#14532D]">{t.title}</h3>}
                          <p className="mt-1 whitespace-pre-line text-sm text-[#1F2937]">{t.body}</p>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── GRADES ─────────────────────────────────────────────────── */}
              {tab === 'grades' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-[#14532D]">Bảng điểm & Lịch sử làm bài</h2>
                      <p className="text-xs text-[#64748B]">Hỗ trợ nhập điểm giả định (What-if Grades) mà không làm thay đổi dữ liệu gốc.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={exportGradesCsv}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8E4] px-2.5 py-1.5 text-xs font-medium hover:bg-[#F4F7F5]"
                      >
                        <Download className="h-3.5 w-3.5" /> Xuất CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8E4] px-2.5 py-1.5 text-xs font-medium hover:bg-[#F4F7F5]"
                      >
                        <Printer className="h-3.5 w-3.5" /> In bảng điểm
                      </button>
                    </div>
                  </div>

                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    {gradesData?.note || 'Điểm luyện tập và kiểm tra từ SenExam không phải điểm chính thức của ĐHQGHN. Bài chưa chấm không bị tính là 0 điểm.'}
                  </div>

                  {/* Summary cards */}
                  {computedWhatIfSummary && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="rounded-lg border border-[#E2E8E4] bg-[#F4F7F5] p-3">
                        <div className="text-[11px] text-[#64748B]">Điểm trung bình</div>
                        <div className="text-lg font-bold text-[#166534]">
                          {computedWhatIfSummary.simpleAverage10 ?? '—'}
                        </div>
                      </div>
                      <div className="rounded-lg border border-[#E2E8E4] bg-[#F4F7F5] p-3">
                        <div className="text-[11px] text-[#64748B]">Điểm theo trọng số</div>
                        <div className="text-lg font-bold text-[#14532D]">
                          {computedWhatIfSummary.weightedScore10 ?? '—'}
                        </div>
                      </div>
                      <div className="rounded-lg border border-[#E2E8E4] bg-[#F4F7F5] p-3">
                        <div className="text-[11px] text-[#64748B]">Bài đã chấm</div>
                        <div className="text-lg font-bold text-[#1F2937]">{computedWhatIfSummary.gradedCount}</div>
                      </div>
                      <div className="rounded-lg border border-[#E2E8E4] bg-[#F4F7F5] p-3">
                        <div className="text-[11px] text-[#64748B]">Chưa chấm (bỏ qua)</div>
                        <div className="text-lg font-bold text-[#64748B]">{computedWhatIfSummary.ungradedCount}</div>
                      </div>
                    </div>
                  )}

                  <div className="overflow-x-auto rounded-lg border border-[#E2E8E4]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#E2E8E4] bg-[#F4F7F5] text-xs uppercase text-[#64748B]">
                        <tr>
                          <th className="px-3 py-2.5">Tên bài kiểm tra</th>
                          <th className="px-3 py-2.5">Nguồn</th>
                          <th className="px-3 py-2.5">Ngày làm</th>
                          <th className="px-3 py-2.5">Trạng thái</th>
                          <th className="px-3 py-2.5">Điểm</th>
                          <th className="px-3 py-2.5">Giả định</th>
                          <th className="px-3 py-2.5 text-right">Chi tiết</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8E4]">
                        {!gradesData?.rows?.length ? (
                          <tr>
                            <td colSpan={7} className="px-3 py-8 text-center text-sm text-[#64748B]">
                              Chưa có bài kiểm tra nào gắn với môn học này.
                            </td>
                          </tr>
                        ) : (
                          gradesData.rows.map((r: any) => {
                            const src = getGradeSourceLabel(
                              whatIfScores[r.id]?.trim() ? 'what_if' : r.sourceType
                            )
                            return (
                              <tr key={r.id}>
                                <td className="px-3 py-2.5 font-semibold text-[#1F2937]">{r.title}</td>
                                <td className="px-3 py-2.5">
                                  <span className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-medium ${src.className}`}>
                                    {src.label}
                                  </span>
                                </td>
                                <td className="px-3 py-2.5 text-xs text-[#64748B]">
                                  {r.submittedAt ? new Date(r.submittedAt).toLocaleDateString('vi-VN') : '—'}
                                </td>
                                <td className="px-3 py-2.5 text-xs">
                                  {r.status === 'completed' ? 'Hoàn thành' : 'Chưa làm'}
                                </td>
                                <td className="px-3 py-2.5 font-bold text-[#166534]">
                                  {r.score !== null ? `${r.score}/${r.maxScore}` : '—'}
                                </td>
                                <td className="px-3 py-2.5">
                                  <input
                                    type="number"
                                    min={0}
                                    max={r.maxScore || 10}
                                    step={0.1}
                                    value={whatIfScores[r.id] ?? ''}
                                    onChange={(e) =>
                                      setWhatIfScores((prev) => ({ ...prev, [r.id]: e.target.value }))
                                    }
                                    placeholder="Thử"
                                    className="w-16 rounded border border-[#E2E8E4] px-1.5 py-0.5 text-xs"
                                  />
                                </td>
                                <td className="px-3 py-2.5 text-right">
                                  {r.reviewHref ? (
                                    <Link href={r.reviewHref} className="text-xs font-semibold text-[#166534] hover:underline">
                                      Xem lại
                                    </Link>
                                  ) : '—'}
                                </td>
                              </tr>
                            )
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ── PEOPLE ─────────────────────────────────────────────────── */}
              {tab === 'people' && (
                <div className="space-y-3">
                  <h2 className="text-base font-bold text-[#14532D] flex items-center gap-2">
                    <Users className="h-4 w-4" /> Mọi người trong môn học
                  </h2>
                  {!(data.people || []).length ? (
                    <p className="text-sm text-[#64748B] py-6">Danh sách thành viên chưa được đồng bộ.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {data.people.map((p: any) => (
                        <div key={p.id} className="flex items-center gap-3 rounded-lg border border-[#E2E8E4] p-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#DCFCE7] text-[#14532D] font-bold text-xs">
                            {String(p.fullName || 'SV').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#1F2937]">{p.fullName}</p>
                            <p className="text-[11px] text-[#64748B]">{p.roleInCourse === 'teacher' ? 'Giảng viên / Trợ giảng' : 'Sinh viên'}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── FILES ──────────────────────────────────────────────────── */}
              {tab === 'files' && (() => {
                const filteredFiles = (filesData.files || [])
                  .filter((f: any) => selectedFolder === 'all' || f.folder_id === selectedFolder)
                  .filter((f: any) => !fileQuery.trim() || String(f.title || '').toLowerCase().includes(fileQuery.trim().toLowerCase()))
                  .sort((a: any, b: any) =>
                    fileSort === 'date'
                      ? new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
                      : String(a.title || '').localeCompare(String(b.title || ''), 'vi')
                  )

                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-base font-bold text-[#14532D]">Tập tin & Kho tài liệu môn học</h2>
                      <div className="flex items-center gap-2">
                        <input
                          value={fileQuery}
                          onChange={(e) => setFileQuery(e.target.value)}
                          placeholder="Tìm tài liệu..."
                          className="rounded-lg border border-[#E2E8E4] bg-[#F4F7F5] px-3 py-1 text-xs"
                        />
                        <select
                          value={fileSort}
                          onChange={(e) => setFileSort(e.target.value as any)}
                          className="rounded-lg border border-[#E2E8E4] bg-white px-2 py-1 text-xs"
                        >
                          <option value="name">Sắp xếp theo tên</option>
                          <option value="date">Mới nhất trước</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-4">
                      <div className="rounded-lg border border-[#E2E8E4] bg-[#F4F7F5] p-2 space-y-1">
                        <button
                          type="button"
                          onClick={() => setSelectedFolder('all')}
                          className={`flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-xs font-medium ${selectedFolder === 'all' ? 'bg-white text-[#14532D] font-bold' : 'text-[#64748B]'}`}
                        >
                          <FolderOpen className="h-4 w-4" /> Tất cả tài liệu
                        </button>
                        {filesData.folders.map((folder: any) => (
                          <button
                            key={folder.id}
                            type="button"
                            onClick={() => setSelectedFolder(folder.id)}
                            className={`flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-xs font-medium ${selectedFolder === folder.id ? 'bg-white text-[#14532D] font-bold' : 'text-[#64748B]'}`}
                          >
                            <Folder className="h-4 w-4" /> {folder.name}
                          </button>
                        ))}
                      </div>

                      <div className="space-y-2">
                        {filteredFiles.length === 0 ? (
                          <p className="rounded-lg border border-dashed border-[#E2E8E4] p-8 text-center text-sm text-[#64748B]">
                            Chưa có tập tin nào trong thư mục này.
                          </p>
                        ) : (
                          filteredFiles.map((f: any) => {
                            const safeUrl = sanitizePortalUrl(f.url)
                            return (
                              <div key={f.id} className="flex items-center justify-between gap-3 rounded-lg border border-[#E2E8E4] p-3">
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-[#1F2937]">{f.title}</p>
                                  <p className="text-[11px] text-[#64748B]">
                                    {f.file_type || 'Tài liệu'} • {f.uploaded_by_name || 'Hệ thống'}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  {safeUrl && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => setPreviewFile(f)}
                                        className="rounded border border-[#E2E8E4] px-2.5 py-1 text-xs font-medium hover:bg-[#F4F7F5]"
                                      >
                                        Xem trước
                                      </button>
                                      <a
                                        href={safeUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 rounded bg-[#166534] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#14532D]"
                                      >
                                        Mở <ExternalLink className="h-3 w-3" />
                                      </a>
                                    </>
                                  )}
                                </div>
                              </div>
                            )
                          })
                        )}
                      </div>
                    </div>

                    {previewFile && (
                      <div className="rounded-xl border border-[#166534]/30 bg-[#F4F7F5] p-3.5 space-y-2.5 shadow-sm">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-bold text-[#14532D]">Xem trước: {previewFile.title}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            {!isPortalAudioMaterial(previewFile) && (
                              <button
                                type="button"
                                onClick={() => setPdfMode((m) => (m === 'native' ? 'gdocs' : 'native'))}
                                className="rounded-lg border border-[#E2E8E4] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2937] hover:bg-[#F4F7F5]"
                                title="Đổi trình xem nếu PDF không hiển thị"
                              >
                                {pdfMode === 'native' ? 'Thử Google Viewer' : 'Xem trực tiếp'}
                              </button>
                            )}
                            {sanitizePortalUrl(previewFile.url) && (
                              <a
                                href={sanitizePortalUrl(previewFile.url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8E4] bg-white px-2.5 py-1 text-xs font-semibold text-[#166534] hover:bg-[#DCFCE7]"
                              >
                                Mở tab mới <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                            <button type="button" onClick={() => setPreviewFile(null)} className="rounded-lg border border-[#E2E8E4] bg-white px-2 py-1 text-xs font-semibold text-[#64748B] hover:text-[#1F2937]">
                              Đóng
                            </button>
                          </div>
                        </div>
                        {isPortalAudioMaterial(previewFile) ? (
                          <div className="rounded-lg border border-[#E2E8E4] bg-white p-3">
                            <FepnAudioLectureViewer
                              material={{
                                id: String(previewFile.id),
                                title: previewFile.title,
                                file_url: sanitizePortalUrl(previewFile.url),
                                description: previewFile.description || '',
                                extra_info: previewFile.extra_info || '',
                                created_at: previewFile.created_at,
                              }}
                              isAdmin={ctx.actor.isAdmin}
                            />
                          </div>
                        ) : (
                          <iframe
                            key={`${previewFile.id}-${pdfMode}`}
                            src={getPortalEmbedUrl(previewFile.url, previewFile.file_type, pdfMode)}
                            title={previewFile.title}
                            allow="autoplay; fullscreen"
                            className="h-[580px] w-full rounded-lg border border-[#E2E8E4] bg-white"
                          />
                        )}
                      </div>
                    )}
                  </div>
                )
              })()}

              {/* ── SYLLABUS ───────────────────────────────────────────────── */}
              {tab === 'syllabus' && (
                <div className="space-y-3">
                  <h2 className="text-base font-bold text-[#14532D]">Chương trình học</h2>
                  <div className="rounded-lg border border-[#E2E8E4] bg-[#F4F7F5] p-4 text-sm text-[#1F2937] space-y-2">
                    <p><strong>Mã học phần:</strong> {data.course.code || '—'}</p>
                    <p><strong>Tên học phần:</strong> {data.course.title}</p>
                    <p><strong>Khoa / Đơn vị:</strong> {data.course.faculty || 'ĐHQGHN'}</p>
                    <p><strong>Số tín chỉ:</strong> {data.course.credits || 'Đang cập nhật'}</p>
                    <p className="pt-2 border-t border-[#E2E8E4] text-[#64748B] whitespace-pre-line">
                      {data.course.syllabus_html || data.course.description || 'Đề cương chi tiết đang được cập nhật.'}
                    </p>
                  </div>
                </div>
              )}

              {/* ── QUIZZES ────────────────────────────────────────────────── */}
              {tab === 'quizzes' && (
                <div className="space-y-3">
                  <h2 className="text-base font-bold text-[#14532D]">Các câu hỏi kiểm tra & Đề thi</h2>
                  <p className="text-xs text-[#64748B]">Mọi bài kiểm tra đều chạy trực tiếp trên hệ thống khảo thí SenExam hiện có.</p>
                  {!(data.quizzes || []).length ? (
                    <div className="rounded-lg border border-dashed border-[#E2E8E4] p-8 text-center text-sm text-[#64748B]">
                      Chưa có bài kiểm tra nào được liên kết với môn học này.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {data.quizzes.map((q: any) => {
                        const href = q.exam_id
                          ? `/new-exams/${q.exam_id}`
                          : sanitizePortalUrl(q.external_url) || '/new-sen-ground'
                        return (
                          <div key={q.id} className="rounded-lg border border-[#E2E8E4] p-4 flex flex-col justify-between gap-3">
                            <div>
                              <span className="rounded bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#14532D]">
                                {q.quiz_type || 'Kiểm tra'}
                              </span>
                              <h3 className="mt-2 text-sm font-bold text-[#1F2937]">{q.title}</h3>
                              <p className="mt-1 text-xs text-[#64748B]">
                                {q.question_count ? `${q.question_count} câu` : ''}
                                {q.duration_minutes ? ` • ${q.duration_minutes} phút` : ''}
                              </p>
                            </div>
                            <Link
                              href={href}
                              className="inline-flex items-center justify-center rounded-lg bg-[#166534] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#14532D]"
                            >
                              Làm bài trên SenExam
                            </Link>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </CourseWorkspaceShell>
          )}
        </PortalShell>
      )}
    </PortalAccessGuard>
  )
}
