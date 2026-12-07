'use client'

import React, { useEffect, useState } from 'react'
import { Plus, Upload, Eye, Trash2, Save, X } from 'lucide-react'
import DhqghnAdminGuard from '@/components/dhqghn/DhqghnAdminGuard'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'
import TheoryMarkdownRenderer from '@/components/dhqghn/TheoryMarkdownRenderer'
import { canPublishContent, type VnuRole } from '@/lib/dhqghnUtils'

function ExerciseBankAdmin({ actorRole }: { actorRole: VnuRole }) {
  const [subjects, setSubjects] = useState<any[]>([])
  const [units, setUnits] = useState<any[]>([])
  const [articles, setArticles] = useState<any[]>([])
  const [questions, setQuestions] = useState<any[]>([])
  const [selectedSubjectId, setSelectedSubjectId] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [msg, setMsg] = useState('')

  // Question Editor State
  const [editingId, setEditingId] = useState<string | null>(null)
  const [unitId, setUnitId] = useState('')
  const [theoryArticleId, setTheoryArticleId] = useState('')
  const [questionType, setQuestionType] = useState('single_choice')
  const [stemMd, setStemMd] = useState('')
  const [difficulty, setDifficulty] = useState('medium')
  const [tagsText, setTagsText] = useState('')
  const [explanationMd, setExplanationMd] = useState('')
  const [distractorNotesMd, setDistractorNotesMd] = useState('')
  const [correctTextAnswer, setCorrectTextAnswer] = useState('')
  const [status, setStatus] = useState('draft')
  const [options, setOptions] = useState([
    { option_key: 'A', content_md: '', is_correct: true },
    { option_key: 'B', content_md: '', is_correct: false },
    { option_key: 'C', content_md: '', is_correct: false },
    { option_key: 'D', content_md: '', is_correct: false },
  ])

  // Modals
  const [previewQuestion, setPreviewQuestion] = useState<any>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [importFormat, setImportFormat] = useState<'json' | 'csv'>('json')
  const [importRaw, setImportRaw] = useState('')
  const [dryRunResult, setDryRunResult] = useState<any>(null)

  const loadMeta = async () => {
    const [subRes, artRes] = await Promise.all([
      dhqghnFetch('/api/dhqghn/admin/subjects').then((r) => r.json()),
      dhqghnFetch('/api/dhqghn/admin/theory').then((r) => r.json()),
    ])
    if (subRes.success) {
      setSubjects(subRes.subjects || [])
      setUnits(subRes.units || [])
      if (!selectedSubjectId && subRes.subjects?.[0]?.id) {
        setSelectedSubjectId(subRes.subjects[0].id)
      }
    }
    if (artRes.success) setArticles(artRes.articles || [])
  }

  const loadQuestions = async () => {
    if (!selectedSubjectId) return
    const res = await dhqghnFetch(
      `/api/dhqghn/admin/exercise?subjectId=${selectedSubjectId}&page=${page}&limit=20`
    )
    const d = await res.json().catch(() => ({}))
    if (d.success) {
      setQuestions(d.questions || [])
      setTotal(d.total || 0)
    }
  }

  useEffect(() => {
    loadMeta()
  }, [])

  useEffect(() => {
    loadQuestions()
  }, [selectedSubjectId, page])

  const resetForm = () => {
    setEditingId(null)
    setStemMd('')
    setExplanationMd('')
    setDistractorNotesMd('')
    setCorrectTextAnswer('')
    setTagsText('')
    setStatus('draft')
    setOptions([
      { option_key: 'A', content_md: '', is_correct: true },
      { option_key: 'B', content_md: '', is_correct: false },
      { option_key: 'C', content_md: '', is_correct: false },
      { option_key: 'D', content_md: '', is_correct: false },
    ])
  }

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg('')
    const isChoiceType = ['single_choice', 'multiple_choice', 'true_false'].includes(questionType)
    const cleanOptions = isChoiceType ? options.filter((o) => o.content_md.trim() !== '') : []

    const payload = {
      id: editingId || undefined,
      subjectId: selectedSubjectId,
      unitId: unitId || null,
      theoryArticleId: theoryArticleId || null,
      questionType,
      stemMd,
      options: cleanOptions,
      correctAnswerJson: isChoiceType
        ? cleanOptions.filter((o) => o.is_correct).map((o) => o.option_key)
        : correctTextAnswer,
      explanationMd,
      distractorNotesMd,
      difficulty,
      tags: tagsText.split(',').map((s) => s.trim()).filter(Boolean),
      status,
    }

    const res = await dhqghnFetch('/api/dhqghn/admin/exercise', {
      method: editingId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const d = await res.json().catch(() => ({}))
    if (!res.ok) {
      setMsg(d.error || 'Lỗi lưu câu hỏi')
      return
    }
    setMsg(d.duplicateWarning ? `Đã lưu (${d.duplicateWarning})` : 'Đã lưu câu hỏi thành công')
    resetForm()
    loadQuestions()
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Xác nhận lưu trữ (xóa mềm) câu hỏi này?')) return
    await dhqghnFetch(`/api/dhqghn/admin/exercise?id=${id}`, { method: 'DELETE' })
    loadQuestions()
  }

  const runImport = async (dryRun: boolean) => {
    const res = await dhqghnFetch('/api/dhqghn/admin/exercise/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subjectId: selectedSubjectId,
        unitId: unitId || null,
        format: importFormat,
        raw: importRaw,
        dryRun,
        skipDuplicates: true,
        targetStatus: canPublishContent(actorRole) ? 'published' : 'draft',
      }),
    })
    const d = await res.json().catch(() => ({}))
    if (dryRun) {
      setDryRunResult(d)
    } else if (d.success) {
      setImportOpen(false)
      setDryRunResult(null)
      setImportRaw('')
      setMsg(`Đã nhập thành công ${d.insertedCount} câu hỏi (bỏ qua ${d.skippedCount} câu trùng lặp)`)
      loadQuestions()
    } else {
      setMsg(d.error || 'Lỗi nhập hàng loạt')
    }
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-950/40 px-4 py-2.5 text-xs font-medium text-blue-700 dark:text-blue-200">
          {msg}
        </div>
      )}

      {/* Subject Filter + Import Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={selectedSubjectId}
          onChange={(e) => {
            setSelectedSubjectId(e.target.value)
            setPage(1)
          }}
          className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold"
        >
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setImportOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50"
        >
          <Upload className="h-3.5 w-3.5 text-blue-600" />
          <span>Nhập hàng loạt (JSON / CSV)</span>
        </button>
      </div>

      {/* Create / Edit Question Form */}
      <form
        onSubmit={handleSaveQuestion}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Plus className="h-4 w-4 text-blue-600" /> {editingId ? 'Sửa câu hỏi' : 'Thêm câu hỏi mới'}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-slate-500 hover:underline">
              Hủy sửa
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <select
            value={questionType}
            onChange={(e) => setQuestionType(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs"
          >
            <option value="single_choice">Trắc nghiệm 1 đáp án</option>
            <option value="multiple_choice">Trắc nghiệm nhiều đáp án</option>
            <option value="true_false">Đúng / Sai</option>
            <option value="fill_blank">Điền đáp án</option>
            <option value="essay">Tự luận ôn tập</option>
          </select>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs"
          >
            <option value="easy">Dễ</option>
            <option value="medium">Trung bình</option>
            <option value="hard">Khó</option>
          </select>

          <select
            value={unitId}
            onChange={(e) => setUnitId(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs"
          >
            <option value="">-- Chương / Bài --</option>
            {units.filter((u) => u.subject_id === selectedSubjectId).map((u) => (
              <option key={u.id} value={u.id}>{u.title}</option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs"
          >
            <option value="draft">Draft</option>
            <option value="in_review">In review</option>
            {canPublishContent(actorRole) && <option value="published">Published</option>}
            {canPublishContent(actorRole) && <option value="hidden">Hidden</option>}
          </select>
        </div>

        <textarea
          required
          rows={3}
          value={stemMd}
          onChange={(e) => setStemMd(e.target.value)}
          placeholder="Nội dung câu hỏi (hỗ trợ Markdown & LaTeX)..."
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs"
        />

        {['single_choice', 'multiple_choice', 'true_false'].includes(questionType) ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {options.map((opt, idx) => (
              <div key={opt.option_key} className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 p-2">
                <input
                  type={questionType === 'multiple_choice' ? 'checkbox' : 'radio'}
                  name="correctOption"
                  checked={opt.is_correct}
                  onChange={() =>
                    setOptions((prev) =>
                      prev.map((o, i) =>
                        questionType === 'multiple_choice'
                          ? i === idx
                            ? { ...o, is_correct: !o.is_correct }
                            : o
                          : { ...o, is_correct: i === idx }
                      )
                    )
                  }
                />
                <span className="text-xs font-bold">{opt.option_key}.</span>
                <input
                  value={opt.content_md}
                  onChange={(e) =>
                    setOptions((prev) =>
                      prev.map((o, i) => (i === idx ? { ...o, content_md: e.target.value } : o))
                    )
                  }
                  placeholder={`Phương án ${opt.option_key}...`}
                  className="flex-1 bg-transparent text-xs focus:outline-none"
                />
              </div>
            ))}
          </div>
        ) : (
          <input
            value={correctTextAnswer}
            onChange={(e) => setCorrectTextAnswer(e.target.value)}
            placeholder="Đáp án đúng / gợi ý trả lời..."
            className="h-9 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <textarea
            rows={2}
            value={explanationMd}
            onChange={(e) => setExplanationMd(e.target.value)}
            placeholder="Giải thích vì sao đáp án đúng..."
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 text-xs"
          />
          <textarea
            rows={2}
            value={distractorNotesMd}
            onChange={(e) => setDistractorNotesMd(e.target.value)}
            placeholder="Giải thích phương án dễ nhầm (nếu có)..."
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 text-xs"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            value={theoryArticleId}
            onChange={(e) => setTheoryArticleId(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs"
          >
            <option value="">-- Liên kết bài lý thuyết --</option>
            {articles.filter((a) => a.subject_id === selectedSubjectId).map((a) => (
              <option key={a.id} value={a.id}>{a.title}</option>
            ))}
          </select>
          <input
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="Tags (phân cách dấu phẩy)..."
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <button
            type="submit"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white"
          >
            <Save className="h-3.5 w-3.5" /> Lưu câu hỏi
          </button>
        </div>
      </form>

      {/* Question Bank List */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between text-xs">
          <span className="font-bold">Ngân hàng câu hỏi ({total})</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded border px-2 py-1 disabled:opacity-40"
            >
              Trước
            </button>
            <span>Trang {page}</span>
            <button
              type="button"
              disabled={page * 20 >= total}
              onClick={() => setPage((p) => p + 1)}
              className="rounded border px-2 py-1 disabled:opacity-40"
            >
              Sau
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {questions.map((q) => (
            <div key={q.id} className="p-4 flex items-start justify-between gap-4 text-xs">
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="rounded bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 font-semibold text-blue-700 dark:text-blue-300">
                    {q.question_type}
                  </span>
                  <span className="uppercase font-semibold text-slate-500">{q.status}</span>
                  <span className="text-slate-400">{q.difficulty}</span>
                </div>
                <div className="font-medium text-slate-900 dark:text-white line-clamp-2">{q.stem_md}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewQuestion(q)}
                  className="rounded border border-slate-200 dark:border-slate-700 px-2 py-1 hover:bg-slate-50"
                  title="Xem trước dưới góc nhìn sinh viên"
                >
                  <Eye className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(q.id)
                    setStemMd(q.stem_md)
                    setQuestionType(q.question_type)
                    setDifficulty(q.difficulty)
                    setUnitId(q.unit_id || '')
                    setTheoryArticleId(q.theory_article_id || '')
                    setExplanationMd(q.explanation_md || '')
                    setDistractorNotesMd(q.distractor_notes_md || '')
                    setTagsText(Array.isArray(q.tags) ? q.tags.join(', ') : '')
                    setStatus(q.status)
                    if (Array.isArray(q.options) && q.options.length > 0) {
                      setOptions(q.options)
                    }
                  }}
                  className="rounded border border-slate-200 dark:border-slate-700 px-2.5 py-1 font-semibold hover:bg-slate-50"
                >
                  Sửa
                </button>
                {canPublishContent(actorRole) && (
                  <button
                    type="button"
                    onClick={() => handleDelete(q.id)}
                    className="rounded border border-rose-200 px-2 py-1 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Student Preview Modal */}
      {previewQuestion && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-blue-600">Xem trước góc nhìn sinh viên</span>
              <button type="button" onClick={() => setPreviewQuestion(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <TheoryMarkdownRenderer content={previewQuestion.stem_md} fontScale="sm" />
            <div className="space-y-1.5">
              {(previewQuestion.options || []).map((o: any) => (
                <div key={o.option_key} className="rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 text-xs">
                  <strong>{o.option_key}.</strong> {o.content_md}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bulk Import Modal */}
      {importOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Nhập câu hỏi hàng loạt (CSV / JSON)</h3>
              <button type="button" onClick={() => setImportOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex gap-2">
              {(['json', 'csv'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setImportFormat(fmt)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold uppercase ${
                    importFormat === fmt ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>

            <textarea
              rows={10}
              value={importRaw}
              onChange={(e) => setImportRaw(e.target.value)}
              placeholder={
                importFormat === 'json'
                  ? '[{"stem_md": "Câu hỏi?", "question_type": "single_choice", "options": [{"option_key": "A", "content_md": "Đáp án A", "is_correct": true}]}]'
                  : 'stem_md,question_type,option_a,option_b,correct_answer,explanation_md\n"Câu hỏi?",single_choice,"Đáp án A","Đáp án B",A,"Giải thích"'
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 font-mono text-xs"
            />

            {dryRunResult && (
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs space-y-1">
                <div>Hợp lệ: <strong>{dryRunResult.validCount}</strong> • Trùng lặp phát hiện: <strong>{dryRunResult.duplicateCount}</strong> • Lỗi: <strong>{dryRunResult.errors?.length || 0}</strong></div>
                {(dryRunResult.errors || []).slice(0, 5).map((err: any, i: number) => (
                  <div key={i} className="text-rose-600">Dòng {err.row}: {err.error}</div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => runImport(true)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold"
              >
                Kiểm tra dữ liệu trước
              </button>
              <button
                type="button"
                onClick={() => runImport(false)}
                className="rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
              >
                Xác nhận nhập vào DB
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function DhqghnAdminExercisePage() {
  return (
    <DhqghnAdminGuard minRole="editor">
      {(actor) => <ExerciseBankAdmin actorRole={actor.role} />}
    </DhqghnAdminGuard>
  )
}
