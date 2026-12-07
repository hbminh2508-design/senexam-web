'use client'

import React, { useEffect, useState } from 'react'
import { Plus, Search, Save, Trash2, ExternalLink, X } from 'lucide-react'
import DhqghnAdminGuard from '@/components/dhqghn/DhqghnAdminGuard'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'
import { canPublishContent, type VnuRole } from '@/lib/dhqghnUtils'

function TestCatalogAdmin({ actorRole }: { actorRole: VnuRole }) {
  const [subjects, setSubjects] = useState<any[]>([])
  const [tests, setTests] = useState<any[]>([])
  const [selectedSubjectId, setSelectedSubjectId] = useState('')
  const [msg, setMsg] = useState('')

  // Form
  const [title, setTitle] = useState('')
  const [testType, setTestType] = useState('practice')
  const [questionCount, setQuestionCount] = useState(40)
  const [durationMinutes, setDurationMinutes] = useState(45)
  const [sourceLabel, setSourceLabel] = useState('')
  const [description, setDescription] = useState('')
  const [examId, setExamId] = useState('')
  const [externalUrl, setExternalUrl] = useState('')
  const [status, setStatus] = useState('draft')

  // SenExam Exam Picker Modal
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerQuery, setPickerQuery] = useState('')
  const [pickerExams, setPickerExams] = useState<any[]>([])

  const loadAll = async () => {
    const [subRes, testRes] = await Promise.all([
      dhqghnFetch('/api/dhqghn/admin/subjects').then((r) => r.json()),
      dhqghnFetch('/api/dhqghn/admin/tests').then((r) => r.json()),
    ])
    if (subRes.success) {
      setSubjects(subRes.subjects || [])
      if (!selectedSubjectId && subRes.subjects?.[0]?.id) setSelectedSubjectId(subRes.subjects[0].id)
    }
    if (testRes.success) setTests(testRes.tests || [])
  }

  useEffect(() => {
    loadAll()
  }, [])

  const searchSenExamTests = async (q = pickerQuery) => {
    const res = await dhqghnFetch(`/api/dhqghn/admin/exams-picker?q=${encodeURIComponent(q)}`)
    const d = await res.json().catch(() => ({}))
    if (d.success) setPickerExams(d.exams || [])
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg('')
    const res = await dhqghnFetch('/api/dhqghn/admin/tests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subjectId: selectedSubjectId,
        title,
        testType,
        questionCount,
        durationMinutes,
        sourceLabel,
        description,
        examId,
        externalUrl,
        status,
      }),
    })
    const d = await res.json().catch(() => ({}))
    if (!res.ok) {
      setMsg(d.error || 'Không thể thêm đề thi vào danh mục')
      return
    }
    setTitle('')
    setExamId('')
    setExternalUrl('')
    setDescription('')
    setMsg('Đã thêm đề thi vào danh mục')
    loadAll()
  }

  const handleStatusChange = async (id: string, nextStatus: string) => {
    const res = await dhqghnFetch('/api/dhqghn/admin/tests', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: nextStatus }),
    })
    const d = await res.json().catch(() => ({}))
    if (!res.ok) {
      setMsg(d.error || 'Không thể cập nhật')
      return
    }
    loadAll()
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Xóa mềm đề thi này khỏi danh mục?')) return
    await dhqghnFetch(`/api/dhqghn/admin/tests?id=${id}`, { method: 'DELETE' })
    loadAll()
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-950/40 px-4 py-2.5 text-xs font-medium text-blue-700 dark:text-blue-200">
          {msg}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Plus className="h-4 w-4 text-blue-600" /> Thêm đề vào danh mục (liên kết hệ thống thi có sẵn)
          </h2>
          <button
            type="button"
            onClick={() => {
              setPickerOpen(true)
              searchSenExamTests('')
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-950/50 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300"
          >
            <Search className="h-3.5 w-3.5" /> Chọn đề có sẵn từ SenExam
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tên đề kiểm tra..."
            className="h-9 sm:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <select
            value={testType}
            onChange={(e) => setTestType(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs"
          >
            <option value="midterm">Giữa kỳ</option>
            <option value="final">Cuối kỳ</option>
            <option value="practice">Đề luyện tập</option>
            <option value="reference">Đề tham khảo</option>
          </select>
          <input
            type="number"
            value={questionCount}
            onChange={(e) => setQuestionCount(Number(e.target.value))}
            placeholder="Số câu hỏi"
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <input
            type="number"
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value))}
            placeholder="Thời gian (phút)"
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs"
          >
            <option value="draft">Draft</option>
            <option value="coming_soon">Coming soon</option>
            {canPublishContent(actorRole) && <option value="published">Published</option>}
            {canPublishContent(actorRole) && <option value="hidden">Hidden</option>}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            value={examId}
            onChange={(e) => setExamId(e.target.value)}
            placeholder="SenExam Exam ID (tự chuyển tới /university-exams/[id])"
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-mono"
          />
          <input
            value={externalUrl}
            onChange={(e) => setExternalUrl(e.target.value)}
            placeholder="Hoặc URL hệ thống thi ngoài (https://...)"
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            value={sourceLabel}
            onChange={(e) => setSourceLabel(e.target.value)}
            placeholder="Nguồn đề (nếu có)..."
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mô tả ngắn..."
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <button
            type="submit"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white"
          >
            <Save className="h-3.5 w-3.5" /> Lưu vào danh mục
          </button>
        </div>
      </form>

      {/* Catalog List */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
        {tests.map((t) => (
          <div key={t.id} className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs">
            <div>
              <div className="font-bold text-slate-900 dark:text-white">{t.title}</div>
              <div className="text-slate-500 mt-0.5">
                {t.test_type} • {t.duration_minutes} phút • {t.exam_id ? `/university-exams/${t.exam_id}` : t.external_url || 'Chưa gắn liên kết'}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {t.exam_id && (
                <a
                  href={`/university-exams/${encodeURIComponent(t.exam_id)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded border border-slate-200 dark:border-slate-700 px-2.5 py-1 hover:bg-slate-50"
                >
                  Kiểm tra link <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <select
                value={t.status}
                onChange={(e) => handleStatusChange(t.id, e.target.value)}
                className="h-8 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2"
              >
                <option value="draft">Draft</option>
                <option value="coming_soon">Coming soon</option>
                <option value="published">Published</option>
                <option value="hidden">Hidden</option>
              </select>
              {canPublishContent(actorRole) && (
                <button
                  type="button"
                  onClick={() => handleDelete(t.id)}
                  className="rounded border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Exam Picker Modal */}
      {pickerOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Chọn đề thi từ hệ thống SenExam</h3>
              <button type="button" onClick={() => setPickerOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex gap-2">
              <input
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder="Tìm tên đề thi..."
                className="h-9 flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
              />
              <button
                type="button"
                onClick={() => searchSenExamTests()}
                className="h-9 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white"
              >
                Tìm
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
              {pickerExams.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    setExamId(ex.id)
                    if (!title) setTitle(ex.title || '')
                    if (ex.duration) setDurationMinutes(Number(ex.duration) || 45)
                    setPickerOpen(false)
                  }}
                  className="w-full py-2.5 px-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between"
                >
                  <span className="font-semibold">{ex.title}</span>
                  <span className="text-slate-400 font-mono">{ex.exam_type} • {ex.duration || 45}p</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function DhqghnAdminTestPage() {
  return (
    <DhqghnAdminGuard minRole="editor">
      {(actor) => <TestCatalogAdmin actorRole={actor.role} />}
    </DhqghnAdminGuard>
  )
}
