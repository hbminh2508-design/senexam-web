'use client'

import React, { useEffect, useState, useCallback, useRef } from 'react'
import Link from 'next/link'
import {
  CheckSquare,
  Play,
  RotateCcw,
  Bookmark,
  CheckCircle2,
  XCircle,
  BookOpen,
  ArrowRight,
  Clock,
  Target,
  ShieldCheck,
} from 'lucide-react'
import { dhqghnFetch } from './dhqghnClient'
import TheoryMarkdownRenderer from './TheoryMarkdownRenderer'
import LegalArticleDrawer from './LegalArticleDrawer'

export default function ExercisePracticeRunner({
  subjectSlug,
  initialLessonSlug = '',
}: {
  subjectSlug: string
  initialLessonSlug?: string
}) {
  const autoLaunchedRef = useRef(false)

  const [meta, setMeta] = useState<any>(null)
  const [loadingMeta, setLoadingMeta] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Session Config
  const [mode, setMode] = useState<
    'coverage' | 'random' | 'unit' | 'tag' | 'wrong' | 'bookmarked' | 'srs' | 'untested' | 'weak' | 'trap' | 'legal'
  >(initialLessonSlug ? 'unit' : 'coverage')
  const [unitId, setUnitId] = useState('')
  const [setId, setSetId] = useState('')
  const [tag, setTag] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const [limit, setLimit] = useState(20)
  const [shuffleOptions, setShuffleOptions] = useState(false)
  const [activeCiteKey, setActiveCiteKey] = useState<string | null>(null)

  // Active Practice Session
  const [questions, setQuestions] = useState<any[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [sessionActive, setSessionActive] = useState(false)
  const [sessionSummary, setSessionSummary] = useState<any>(null)
  const [starting, setStarting] = useState(false)
  const [bookmarkedSet, setBookmarkedSet] = useState<Set<string>>(new Set())

  // Current Answer State
  const [selectedSingle, setSelectedSingle] = useState('')
  const [selectedMulti, setSelectedMulti] = useState<string[]>([])
  const [textAnswer, setTextAnswer] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<any>(null)
  const [scoreStats, setScoreStats] = useState({ total: 0, correct: 0 })
  const [sessionKuLog, setSessionKuLog] = useState<
    Record<string, { title: string; attempts: number; correct: number; theoryHref?: string }>
  >({})

  useEffect(() => {
    if (!subjectSlug) return
    setLoadingMeta(true)
    dhqghnFetch(`/api/dhqghn/subjects/${subjectSlug}/exercise`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.success) throw new Error(d.error || 'Không thể tải ngân hàng câu hỏi')
        setMeta(d)
        if (initialLessonSlug && Array.isArray(d.units)) {
          const matchedUnit = d.units.find((u: any) => u.slug === initialLessonSlug)
          if (matchedUnit) setUnitId(matchedUnit.id)
        }
      })
      .catch((e: any) => setError(e?.message || 'Lỗi tải dữ liệu'))
      .finally(() => setLoadingMeta(false))
  }, [subjectSlug, initialLessonSlug])

  const startSession = useCallback(
    async (overrideMode?: string, extra?: { kuId?: string; qId?: string }) => {
      setStarting(true)
      setError(null)
      setSessionSummary(null)
      try {
        const activeMode = overrideMode || mode
        const res = await dhqghnFetch(`/api/dhqghn/subjects/${subjectSlug}/exercise/session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: activeMode,
            unitId: activeMode === 'unit' ? unitId : '',
            setId,
            tag: activeMode === 'tag' ? tag : '',
            difficulty,
            knowledgeUnitId: extra?.kuId || '',
            questionId: extra?.qId || '',
            limit,
            shuffleOptions,
          }),
        })
        const d = await res.json().catch(() => ({}))
        if (!res.ok || !d.success) {
          throw new Error(d.error || 'Không thể tạo phiên luyện tập')
        }
        setQuestions(d.questions || [])
        setBookmarkedSet(new Set(d.bookmarkedIds || []))
        setCurrentIdx(0)
        setSelectedSingle('')
        setSelectedMulti([])
        setTextAnswer('')
        setFeedback(null)
        setScoreStats({ total: 0, correct: 0 })
        setSessionKuLog({})
        setSessionActive(true)
      } catch (e: any) {
        setError(e?.message || 'Lỗi bắt đầu luyện tập')
      } finally {
        setStarting(false)
      }
    },
    [subjectSlug, mode, unitId, setId, tag, difficulty, limit, shuffleOptions]
  )

  useEffect(() => {
    if (!meta?.subject || autoLaunchedRef.current) return
    const sp = new URLSearchParams(window.location.search)
    const qMode = sp.get('mode')
    const qKu = sp.get('ku')
    const qId = sp.get('questionId')
    if (qId) {
      autoLaunchedRef.current = true
      startSession('random', { qId })
    } else if (qKu) {
      autoLaunchedRef.current = true
      startSession('random', { kuId: qKu })
    } else if (
      qMode &&
      ['coverage', 'random', 'unit', 'tag', 'wrong', 'bookmarked', 'srs', 'untested', 'weak', 'trap', 'legal'].includes(
        qMode
      )
    ) {
      autoLaunchedRef.current = true
      setMode(qMode as any)
      startSession(qMode)
    }
  }, [meta, startSession])

  const currentQuestion = questions[currentIdx] || null

  const handleSubmitAnswer = useCallback(async () => {
    if (!currentQuestion || submitting || feedback) return

    let answer: any = selectedSingle
    if (currentQuestion.question_type === 'multiple_choice') answer = selectedMulti
    else if (
      currentQuestion.question_type === 'fill_blank' ||
      currentQuestion.question_type === 'essay'
    ) {
      answer = textAnswer
    }

    setSubmitting(true)
    try {
      const res = await dhqghnFetch('/api/dhqghn/exercise/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: currentQuestion.id,
          selectedAnswer: answer,
          exerciseSetId: setId || null,
        }),
      })
      const d = await res.json().catch(() => ({}))
      if (d.success) {
        setFeedback(d)
        setScoreStats((prev) => ({
          total: prev.total + 1,
          correct: prev.correct + (d.isCorrect ? 1 : 0),
        }))
        const kuId = currentQuestion.knowledgeUnitId || 'general'
        const kuTitle = currentQuestion.knowledgeUnitTitle || 'Kiến thức chung'
        setSessionKuLog((prev) => {
          const cur = prev[kuId] || { title: kuTitle, attempts: 0, correct: 0 }
          return {
            ...prev,
            [kuId]: {
              title: cur.title,
              attempts: cur.attempts + 1,
              correct: cur.correct + (d.isCorrect ? 1 : 0),
              theoryHref: d.theoryArticle?.href || cur.theoryHref,
            },
          }
        })
      }
    } finally {
      setSubmitting(false)
    }
  }, [currentQuestion, submitting, feedback, selectedSingle, selectedMulti, textAnswer, setId])

  const handleNextQuestion = useCallback(() => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((i) => i + 1)
      setSelectedSingle('')
      setSelectedMulti([])
      setTextAnswer('')
      setFeedback(null)
    }
  }, [currentIdx, questions.length])

  // Keyboard shortcuts (1-4 select option, Enter submit, ArrowRight next)
  useEffect(() => {
    if (!sessionActive || !currentQuestion) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const opts = currentQuestion.options || []
      if (!feedback && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1
        if (opts[idx] && ['single_choice', 'true_false'].includes(currentQuestion.question_type)) {
          setSelectedSingle(opts[idx].id || opts[idx].option_key)
        }
      } else if (e.key === 'Enter' && !feedback) {
        handleSubmitAnswer()
      } else if (e.key === 'ArrowRight' && feedback) {
        handleNextQuestion()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sessionActive, currentQuestion, feedback, handleSubmitAnswer, handleNextQuestion])

  const handleToggleBookmark = async (qId: string) => {
    if (!meta?.subject?.id) return
    const next = new Set(bookmarkedSet)
    const adding = !next.has(qId)
    if (adding) next.add(qId)
    else next.delete(qId)
    setBookmarkedSet(next)

    if (adding) {
      await dhqghnFetch('/api/dhqghn/me/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemType: 'question', itemId: qId, subjectId: meta.subject.id }),
      })
    } else {
      await dhqghnFetch(`/api/dhqghn/me/bookmarks?itemType=question&itemId=${qId}`, {
        method: 'DELETE',
      })
    }
  }

  if (loadingMeta) {
    return (
      <div className="mx-auto max-w-4xl h-64 animate-pulse rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
    )
  }

  if (!meta?.subject) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 p-6 text-center">
        <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
          {error || 'Không tìm thấy học phần'}
        </p>
      </div>
    )
  }

  const { subject, units = [], exerciseSets = [], totalQuestions = 0, tags = [] } = meta

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Link href="/dhqghn-dashboard" className="hover:underline">Tổng quan</Link>
          <span>/</span>
          <Link href="/dhqghn-dashboard/exercise" className="hover:underline">Câu hỏi ôn tập</Link>
          <span>/</span>
          <span className="font-medium text-slate-800 dark:text-slate-200">{subject.short_name}</span>
        </div>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Ôn tập: {subject.name}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Tổng số câu hỏi đã xuất bản: <strong className="text-slate-800 dark:text-slate-200">{totalQuestions}</strong>
            </p>
          </div>
          {sessionActive && (
            <button
              type="button"
              onClick={() => setSessionActive(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Cấu hình lại</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 p-4 text-xs font-medium text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Coming Soon Empty State */}
      {totalQuestions === 0 && !sessionActive ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
          <Clock className="mx-auto h-8 w-8 text-amber-500" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Ngân hàng câu hỏi đang được biên soạn
          </h2>
          <p className="mx-auto max-w-md text-xs text-slate-500 dark:text-slate-400">
            Học phần này chưa có câu hỏi ôn tập được xuất bản. Bạn có thể quay lại sau hoặc xem phần Lý thuyết / Đề kiểm tra.
          </p>
        </div>
      ) : sessionSummary ? (
        /* Session Completion Matrix Summary */
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                <ShieldCheck className="h-5 w-5 text-blue-600" />
                <span>Tổng kết phiên ôn tập</span>
              </h2>
              <p className="text-xs text-slate-500">
                Đạt <strong>{sessionSummary.correct}/{sessionSummary.total}</strong> câu ({sessionSummary.total > 0 ? Math.round((sessionSummary.correct / sessionSummary.total) * 100) : 0}%) trên{' '}
                <strong>{sessionSummary.kus.length}</strong> đơn vị kiến thức.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => startSession('coverage')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white"
              >
                <Target className="h-3.5 w-3.5" />
                <span>Luyện tập tiếp phần còn thiếu</span>
              </button>
              <Link
                href="/dhqghn-dashboard/readiness"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <span>Tổng ôn trước kỳ thi</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/20 p-3.5 space-y-1.5">
              <div className="font-bold text-emerald-700 dark:text-emerald-300">
                Mục làm tốt trong phiên ({sessionSummary.strongKus.length})
              </div>
              {sessionSummary.strongKus.map((k: any, i: number) => (
                <div key={i} className="text-slate-700 dark:text-slate-200">
                  • {k.title} ({k.correct}/{k.attempts})
                </div>
              ))}
              {sessionSummary.strongKus.length === 0 && (
                <div className="text-slate-500">Chưa có mục đạt 100% ở phiên này.</div>
              )}
            </div>

            <div className="rounded-lg border border-rose-200 bg-rose-50/50 dark:border-rose-900 dark:bg-rose-950/20 p-3.5 space-y-1.5">
              <div className="font-bold text-rose-700 dark:text-rose-300">
                Mục cần đọc lại & củng cố ({sessionSummary.weakKus.length})
              </div>
              {sessionSummary.weakKus.map((k: any, i: number) => (
                <div key={i} className="flex items-center justify-between gap-2 text-slate-700 dark:text-slate-200">
                  <span>• {k.title} ({k.correct}/{k.attempts})</span>
                  {k.theoryHref && (
                    <Link href={k.theoryHref} className="text-blue-600 hover:underline shrink-0">
                      Đọc lại →
                    </Link>
                  )}
                </div>
              ))}
              {sessionSummary.weakKus.length === 0 && (
                <div className="text-emerald-700 dark:text-emerald-300">Không có lỗi sai trong phiên này!</div>
              )}
            </div>
          </div>
        </div>
      ) : !sessionActive ? (
        /* Practice Launcher */
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'coverage', label: 'Ôn không bỏ sót kiến thức' },
              { id: 'random', label: 'Ngẫu nhiên' },
              { id: 'unit', label: `Theo ${subject.unit_label}` },
              { id: 'tag', label: 'Theo chủ đề' },
              { id: 'wrong', label: `Câu sai (${meta.wrongCount || 0})` },
              { id: 'bookmarked', label: `Đã lưu (${meta.bookmarkedCount || 0})` },
              { id: 'srs', label: `Ôn SRS đến hạn (${meta.srsDueCount || 0})` },
              { id: 'untested', label: `Chưa làm (${meta.untestedCount || 0})` },
              { id: 'weak', label: 'Phần yếu' },
              { id: 'trap', label: `Câu dễ bẫy (${meta.trapCount || 0})` },
              { id: 'legal', label: `Căn cứ luật (${meta.legalCount || 0})` },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id as any)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  mode === m.id
                    ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {mode === 'unit' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Chọn {subject.unit_label}
                </label>
                <select
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs"
                >
                  <option value="">Tất cả {subject.unit_label}</option>
                  {units.map((u: any) => (
                    <option key={u.id} value={u.id}>
                      {u.title} ({u.questionCount})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {mode === 'tag' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Chọn chủ đề / Tag
                </label>
                <select
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs"
                >
                  <option value="">Tất cả chủ đề</option>
                  {tags.map((t: string) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            )}

            {exerciseSets.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Bộ câu hỏi
                </label>
                <select
                  value={setId}
                  onChange={(e) => setSetId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs"
                >
                  <option value="">Không giới hạn bộ</option>
                  {exerciseSets.map((s: any) => (
                    <option key={s.id} value={s.id}>{s.title}</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Độ khó
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs"
              >
                <option value="">Tất cả độ khó</option>
                <option value="easy">Dễ</option>
                <option value="medium">Trung bình</option>
                <option value="hard">Khó</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Số câu hỏi
              </label>
              <select
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs"
              >
                {[10, 20, 30, 50].map((n) => (
                  <option key={n} value={n}>{n} câu</option>
                ))}
              </select>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={shuffleOptions}
              onChange={(e) => setShuffleOptions(e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>Đảo thứ tự phương án A/B/C/D (chấm theo nội dung phương án gốc)</span>
          </label>

          <button
            type="button"
            disabled={starting}
            onClick={() => startSession()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-5 py-2.5 text-sm font-semibold text-white"
          >
            <Play className="h-4 w-4" />
            <span>{starting ? 'Đang tải câu hỏi...' : 'Bắt đầu luyện tập'}</span>
          </button>
        </div>
      ) : questions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Không có câu hỏi phù hợp với bộ lọc đã chọn.
          </p>
          <button
            type="button"
            onClick={() => setSessionActive(false)}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Quay lại chọn bộ lọc
          </button>
        </div>
      ) : (
        /* Active Question Card */
        <div className="space-y-4">
          {/* Progress Bar */}
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>
              Câu <strong>{currentIdx + 1}</strong> / {questions.length}
            </span>
            <span>
              Đúng: <strong className="text-blue-600">{scoreStats.correct}</strong> / {scoreStats.total}
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="rounded bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 font-semibold text-blue-700 dark:text-blue-300 uppercase">
                  {currentQuestion.question_type}
                </span>
                <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-medium text-slate-600 dark:text-slate-300">
                  {currentQuestion.difficulty}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleToggleBookmark(currentQuestion.id)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                  bookmarkedSet.has(currentQuestion.id)
                    ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${bookmarkedSet.has(currentQuestion.id) ? 'fill-current' : ''}`} />
                <span>{bookmarkedSet.has(currentQuestion.id) ? 'Đã đánh dấu' : 'Đánh dấu'}</span>
              </button>
            </div>

            {/* Stem */}
            <TheoryMarkdownRenderer
              content={currentQuestion.stem_md}
              fontScale="base"
              onOpenLegalCite={(key) => setActiveCiteKey(key)}
            />

            {currentQuestion.image_url && (
              <img
                src={currentQuestion.image_url}
                alt="Minh họa câu hỏi"
                loading="lazy"
                className="max-h-72 rounded-lg border border-slate-200 dark:border-slate-700"
              />
            )}

            {/* Answer Controls by Type */}
            {(currentQuestion.question_type === 'single_choice' ||
              currentQuestion.question_type === 'true_false') && (
              <div className="space-y-2.5">
                {(currentQuestion.options || []).map((opt: any) => {
                  const optToken = opt.id || opt.option_key
                  const selected = selectedSingle === optToken || selectedSingle === opt.option_key
                  const correctOptionIds = Array.isArray(feedback?.correctOptionIds) ? feedback.correctOptionIds : []
                  const correctArr = Array.isArray(feedback?.correctAnswer)
                    ? feedback.correctAnswer
                    : [feedback?.correctAnswer]
                  const isOptCorrect =
                    Boolean(feedback) &&
                    ((opt.id && correctOptionIds.includes(opt.id)) || correctArr.includes(opt.option_key))
                  const isOptWrong = Boolean(feedback) && selected && !feedback.isCorrect

                  return (
                    <button
                      key={opt.id || opt.option_key}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => setSelectedSingle(optToken)}
                      className={`w-full flex items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition-colors ${
                        isOptCorrect
                          ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/30'
                          : isOptWrong
                          ? 'border-rose-500 bg-rose-50/80 dark:bg-rose-950/30'
                          : selected
                          ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/40'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-slate-300 dark:border-slate-600 text-xs font-bold">
                        {opt.option_key}
                      </span>
                      <div className="flex-1 min-w-0">
                        <TheoryMarkdownRenderer content={opt.content_md} fontScale="sm" />
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {currentQuestion.question_type === 'multiple_choice' && (
              <div className="space-y-2.5">
                {(currentQuestion.options || []).map((opt: any) => {
                  const checked = selectedMulti.includes(opt.option_key)
                  return (
                    <button
                      key={opt.id || opt.option_key}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() =>
                        setSelectedMulti((prev) =>
                          prev.includes(opt.option_key)
                            ? prev.filter((k) => k !== opt.option_key)
                            : [...prev, opt.option_key]
                        )
                      }
                      className={`w-full flex items-start gap-3 rounded-xl border p-3.5 text-left text-sm ${
                        checked
                          ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/40'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <CheckSquare className={`h-4 w-4 mt-1 shrink-0 ${checked ? 'text-blue-600' : 'text-slate-400'}`} />
                      <div className="flex-1 min-w-0">
                        <span className="font-bold mr-2">{opt.option_key}.</span>
                        {opt.content_md}
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {(currentQuestion.question_type === 'fill_blank' ||
              currentQuestion.question_type === 'essay') && (
              <textarea
                rows={currentQuestion.question_type === 'essay' ? 5 : 2}
                disabled={Boolean(feedback)}
                value={textAnswer}
                onChange={(e) => setTextAnswer(e.target.value)}
                placeholder={
                  currentQuestion.question_type === 'essay'
                    ? 'Nhập dàn ý hoặc câu trả lời tự luận của bạn để đối chiếu đáp án gợi ý...'
                    : 'Nhập đáp án ngắn gọn...'
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-sm"
              />
            )}

            {/* Submit / Next */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {!feedback ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitAnswer}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white"
                >
                  <span>{submitting ? 'Đang kiểm tra...' : 'Kiểm tra đáp án'}</span>
                </button>
              ) : (
                <div className="flex w-full flex-col gap-3">
                  <div
                    className={`rounded-xl border p-4 space-y-2 ${
                      feedback.isCorrect
                        ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30'
                        : 'border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/30'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-bold">
                      {feedback.isCorrect ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <XCircle className="h-5 w-5 text-rose-600" />
                      )}
                      <span>
                        {feedback.isSelfReview
                          ? 'Gợi ý đáp án tự luận'
                          : feedback.isCorrect
                          ? 'Chính xác!'
                          : `Chưa chính xác. Đáp án đúng: ${Array.isArray(feedback.correctAnswer) ? feedback.correctAnswer.join(', ') : feedback.correctAnswer}`}
                      </span>
                    </div>

                    {feedback.explanationMd && (
                      <div className="text-xs text-slate-700 dark:text-slate-200 pt-1">
                        <strong>Giải thích:</strong>
                        <TheoryMarkdownRenderer
                          content={feedback.explanationMd}
                          fontScale="sm"
                          onOpenLegalCite={(key) => setActiveCiteKey(key)}
                        />
                      </div>
                    )}

                    {Array.isArray(feedback.legalArticles) && feedback.legalArticles.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-300">Căn cứ luật:</span>
                        {feedback.legalArticles.map((art: any) => (
                          <button
                            key={art.cite_key}
                            type="button"
                            onClick={() => setActiveCiteKey(art.cite_key)}
                            className="rounded border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300"
                          >
                            {art.article_number}
                          </button>
                        ))}
                      </div>
                    )}

                    {feedback.distractorNotesMd && (
                      <div className="text-xs text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                        <strong>Lưu ý phương án dễ nhầm:</strong> {feedback.distractorNotesMd}
                      </div>
                    )}

                    {feedback.theoryArticle && (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <Link
                          href={feedback.theoryArticle.href}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>Xem lại lý thuyết: {feedback.theoryArticle.title}</span>
                        </Link>
                        {!feedback.isCorrect && feedback.equivalentQuestionId && (
                          <button
                            type="button"
                            onClick={() => startSession('random', { qId: feedback.equivalentQuestionId })}
                            className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>Thử câu tương đương cùng mục</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end">
                    {currentIdx < questions.length - 1 ? (
                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
                      >
                        <span>Câu tiếp theo</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const kus = Object.values(sessionKuLog)
                          setSessionSummary({
                            ...scoreStats,
                            kus,
                            strongKus: kus.filter((k) => k.correct === k.attempts),
                            weakKus: kus.filter((k) => k.correct < k.attempts),
                          })
                          setSessionActive(false)
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
                      >
                        <span>Hoàn thành phiên ôn tập ({scoreStats.correct}/{scoreStats.total})</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <LegalArticleDrawer citeKey={activeCiteKey} onClose={() => setActiveCiteKey(null)} />
    </div>
  )
}
