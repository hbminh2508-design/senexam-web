'use client'

import React, { useState } from 'react'
import { CheckCircle2, XCircle, RefreshCw, HelpCircle, Scale, RotateCcw } from 'lucide-react'
import { dhqghnFetch } from './dhqghnClient'
import TheoryMarkdownRenderer from './TheoryMarkdownRenderer'

export default function InlineSectionQuiz({
  kuTitle,
  sectionAnchor,
  questions,
  onOpenLegalCite,
  onAttemptRecorded,
}: {
  kuTitle: string
  sectionAnchor: string
  questions: any[]
  onOpenLegalCite?: (citeKey: string) => void
  onAttemptRecorded?: () => void
}) {
  const [activeIdx, setActiveIdx] = useState(0)
  const [selected, setSelected] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<any>(null)
  const [expanded, setExpanded] = useState(false)

  if (!Array.isArray(questions) || questions.length === 0) return null
  const q = questions[activeIdx % questions.length]

  const handleSubmit = async () => {
    if (!q || !selected || submitting) return
    setSubmitting(true)
    try {
      const res = await dhqghnFetch('/api/dhqghn/exercise/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId: q.id, selectedAnswer: selected }),
      })
      const d = await res.json().catch(() => ({}))
      if (d.success) {
        setFeedback(d)
        onAttemptRecorded?.()
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleCycleQuestion = () => {
    setActiveIdx((i) => (i + 1) % questions.length)
    setSelected('')
    setFeedback(null)
  }

  return (
    <div className="my-4 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-blue-800 dark:text-blue-300">
          <HelpCircle className="h-4 w-4 shrink-0" />
          <span>Tự kiểm tra nhanh: {kuTitle}</span>
          <span className="rounded bg-white/80 dark:bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:text-slate-300">
            {q.cognitive_level === 'remember'
              ? 'Nhận biết'
              : q.cognitive_level === 'apply'
              ? 'Vận dụng'
              : 'Thông hiểu'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="rounded-md border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-50"
        >
          {expanded ? 'Thu gọn câu hỏi' : `Làm nhanh (${questions.length} câu)`}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 space-y-3 border-t border-blue-200/70 dark:border-blue-900/60 pt-3">
          <TheoryMarkdownRenderer content={q.stem_md} fontScale="sm" onOpenLegalCite={onOpenLegalCite} />

          <div className="space-y-1.5">
            {(q.options || []).map((opt: any) => {
              const token = opt.id || opt.option_key
              const isSelected = selected === token
              const isCorrect =
                feedback &&
                (opt.id === feedback.correctOptionId || opt.option_key === feedback.correctAnswer)
              const isWrongSelected = feedback && isSelected && !feedback.isCorrect

              return (
                <button
                  key={token}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => setSelected(token)}
                  className={`w-full flex items-start gap-2.5 rounded-lg border p-2.5 text-left text-xs transition-colors ${
                    isCorrect
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                      : isWrongSelected
                      ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40'
                      : isSelected
                      ? 'border-blue-600 bg-white dark:bg-slate-900'
                      : 'border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 hover:bg-white'
                  }`}
                >
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-slate-300 dark:border-slate-600 text-[11px] font-bold">
                    {opt.option_key}
                  </span>
                  <span className="flex-1 text-slate-800 dark:text-slate-200">{opt.content_md}</span>
                </button>
              )
            })}
          </div>

          {!feedback ? (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={!selected || submitting}
                onClick={handleSubmit}
                className="rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                {submitting ? 'Đang chấm...' : 'Kiểm tra đáp án'}
              </button>
              {questions.length > 1 && (
                <button
                  type="button"
                  onClick={handleCycleQuestion}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-blue-600"
                >
                  <RefreshCw className="h-3 w-3" /> Câu khác ({activeIdx + 1}/{questions.length})
                </button>
              )}
            </div>
          ) : (
            <div
              className={`rounded-lg border p-3 text-xs space-y-2 ${
                feedback.isCorrect
                  ? 'border-emerald-200 bg-emerald-50/90 dark:border-emerald-900 dark:bg-emerald-950/30'
                  : 'border-rose-200 bg-rose-50/90 dark:border-rose-900 dark:bg-rose-950/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-bold">
                <span className="inline-flex items-center gap-1.5">
                  {feedback.isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-600" />
                  )}
                  <span>
                    {feedback.isCorrect
                      ? 'Chính xác!'
                      : `Chưa chính xác · Đáp án đúng: ${feedback.correctAnswer}`}
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={`#${sectionAnchor}`}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
                  >
                    <RotateCcw className="h-3 w-3" /> Đọc lại mục này
                  </a>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={handleCycleQuestion}
                      className="inline-flex items-center gap-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <RefreshCw className="h-3 w-3" /> Thử câu tương đương
                    </button>
                  )}
                </div>
              </div>

              {feedback.explanationMd && (
                <TheoryMarkdownRenderer
                  content={feedback.explanationMd}
                  fontScale="sm"
                  onOpenLegalCite={onOpenLegalCite}
                />
              )}

              {Array.isArray(feedback.legalArticles) && feedback.legalArticles.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {feedback.legalArticles.map((art: any) => (
                    <button
                      key={art.cite_key}
                      type="button"
                      onClick={() => onOpenLegalCite?.(art.cite_key)}
                      className="inline-flex items-center gap-1 rounded border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                    >
                      <Scale className="h-3 w-3" /> {art.article_number}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
