'use client'

import React, { useEffect, useState } from 'react'
import { Plus, Trash2, Save, Layers } from 'lucide-react'
import DhqghnAdminGuard from '@/components/dhqghn/DhqghnAdminGuard'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'
import { canPublishContent, type VnuRole } from '@/lib/dhqghnUtils'

function SubjectsManager({ actorRole }: { actorRole: VnuRole }) {
  const [subjects, setSubjects] = useState<any[]>([])
  const [units, setUnits] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')

  // Form học phần mới
  const [name, setName] = useState('')
  const [shortName, setShortName] = useState('')
  const [code, setCode] = useState('')
  const [unitLabel, setUnitLabel] = useState('Chương')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState('coming_soon')

  // Form đơn vị (chương / bài / tuần)
  const [unitSubjectId, setUnitSubjectId] = useState('')
  const [unitTitle, setUnitTitle] = useState('')
  const [unitOrder, setUnitOrder] = useState(1)

  const loadAll = async () => {
    setLoading(true)
    const res = await dhqghnFetch('/api/dhqghn/admin/subjects')
    const d = await res.json().catch(() => ({}))
    if (d.success) {
      setSubjects(d.subjects || [])
      setUnits(d.units || [])
      if (!unitSubjectId && d.subjects?.[0]?.id) setUnitSubjectId(d.subjects[0].id)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadAll()
  }, [])

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg('')
    const res = await dhqghnFetch('/api/dhqghn/admin/subjects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, shortName, code, unitLabel, description, status }),
    })
    const d = await res.json().catch(() => ({}))
    if (!res.ok) {
      setMsg(d.error || 'Lỗi tạo học phần')
      return
    }
    setName('')
    setShortName('')
    setCode('')
    setDescription('')
    setMsg('Đã tạo học phần mới thành công')
    loadAll()
  }

  const handleQuickUpdate = async (subj: any, patch: Record<string, any>) => {
    const res = await dhqghnFetch('/api/dhqghn/admin/subjects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: subj.id, ...patch }),
    })
    const d = await res.json().catch(() => ({}))
    if (!res.ok) {
      setMsg(d.error || 'Không thể cập nhật')
      return
    }
    loadAll()
  }

  const handleDeleteSubject = async (id: string, subjName: string) => {
    if (!window.confirm(`Xác nhận lưu trữ (xóa mềm) học phần "${subjName}"?`)) return
    const res = await dhqghnFetch(`/api/dhqghn/admin/subjects?id=${id}`, { method: 'DELETE' })
    const d = await res.json().catch(() => ({}))
    if (!res.ok) {
      setMsg(d.error || 'Không thể xóa')
      return
    }
    loadAll()
  }

  const handleCreateUnit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!unitSubjectId || !unitTitle) return
    const res = await dhqghnFetch('/api/dhqghn/admin/units', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subjectId: unitSubjectId,
        title: unitTitle,
        sortOrder: unitOrder,
      }),
    })
    const d = await res.json().catch(() => ({}))
    if (res.ok && d.success) {
      setUnitTitle('')
      setUnitOrder((n) => n + 1)
      loadAll()
    } else {
      setMsg(d.error || 'Lỗi tạo chương/bài')
    }
  }

  const handleDeleteUnit = async (id: string) => {
    if (!window.confirm('Xóa mềm đơn vị nội dung này?')) return
    await dhqghnFetch(`/api/dhqghn/admin/units?id=${id}`, { method: 'DELETE' })
    loadAll()
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-950/40 px-4 py-2.5 text-xs font-medium text-blue-800 dark:text-blue-200">
          {msg}
        </div>
      )}

      {/* Thêm học phần */}
      <form
        onSubmit={handleCreateSubject}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Plus className="h-4 w-4 text-blue-600" /> Thêm học phần mới (không cần sửa code)
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tên học phần (VD: Kinh tế chính trị)"
            className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <input
            required
            value={shortName}
            onChange={(e) => setShortName(e.target.value)}
            placeholder="Tên viết tắt (VD: KTCT)"
            className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Mã môn (VD: PEC1008)"
            className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <select
            value={unitLabel}
            onChange={(e) => setUnitLabel(e.target.value)}
            className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          >
            <option value="Bài">Đơn vị: Bài</option>
            <option value="Chương">Đơn vị: Chương</option>
            <option value="Tuần">Đơn vị: Tuần</option>
          </select>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mô tả ngắn học phần..."
            className="h-10 flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          >
            <option value="coming_soon">Coming soon</option>
            <option value="draft">Draft</option>
            {canPublishContent(actorRole) && <option value="published">Published</option>}
            {canPublishContent(actorRole) && <option value="hidden">Hidden</option>}
          </select>
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 text-xs font-semibold text-white"
          >
            <Save className="h-3.5 w-3.5" /> Tạo học phần
          </button>
        </div>
      </form>

      {/* Danh sách học phần */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-800 px-4 py-3 text-xs font-bold text-slate-800 dark:text-slate-200">
          Danh sách học phần ({subjects.length})
        </div>
        {loading ? (
          <div className="p-6 text-xs text-slate-500">Đang tải...</div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {subjects.map((s) => (
              <div key={s.id} className="p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">{s.name}</span>
                    <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold">
                      {s.short_name}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">/{s.slug}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <label className="inline-flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={s.enable_theory}
                        onChange={(e) => handleQuickUpdate(s, { enableTheory: e.target.checked })}
                      />
                      Theory
                    </label>
                    <label className="inline-flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={s.enable_exercise}
                        onChange={(e) => handleQuickUpdate(s, { enableExercise: e.target.checked })}
                      />
                      Exercise
                    </label>
                    <label className="inline-flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={s.enable_test}
                        onChange={(e) => handleQuickUpdate(s, { enableTest: e.target.checked })}
                      />
                      Test
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={s.unit_label}
                    onChange={(e) => handleQuickUpdate(s, { unitLabel: e.target.value })}
                    className="h-8 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs"
                  >
                    <option value="Bài">Bài</option>
                    <option value="Chương">Chương</option>
                    <option value="Tuần">Tuần</option>
                  </select>

                  <select
                    value={s.status}
                    onChange={(e) => handleQuickUpdate(s, { status: e.target.value })}
                    className="h-8 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs"
                  >
                    <option value="coming_soon">Coming soon</option>
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="hidden">Hidden</option>
                  </select>

                  {canPublishContent(actorRole) && (
                    <button
                      type="button"
                      onClick={() => handleDeleteSubject(s.id, s.name)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded border border-rose-200 text-rose-600 hover:bg-rose-50"
                      aria-label="Xóa học phần"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quản lý Chương / Bài / Tuần */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Layers className="h-4 w-4 text-blue-600" /> Quản lý Chương / Bài / Tuần
        </h2>

        <form onSubmit={handleCreateUnit} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <select
            value={unitSubjectId}
            onChange={(e) => setUnitSubjectId(e.target.value)}
            className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <input
            required
            value={unitTitle}
            onChange={(e) => setUnitTitle(e.target.value)}
            placeholder="Tên chương / bài / tuần..."
            className="h-10 sm:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <button
            type="submit"
            className="h-10 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 text-xs font-semibold text-white"
          >
            Thêm mục
          </button>
        </form>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
          {units
            .filter((u) => !unitSubjectId || u.subject_id === unitSubjectId)
            .map((u, idx) => (
              <div key={u.id} className="flex items-center justify-between py-2 text-xs">
                <span>
                  <strong>#{idx + 1}</strong> {u.title} <span className="text-slate-400">({u.slug})</span>
                </span>
                {canPublishContent(actorRole) && (
                  <button
                    type="button"
                    onClick={() => handleDeleteUnit(u.id)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
        </div>
      </div>
    </div>
  )
}

export default function DhqghnAdminSubjectsPage() {
  return (
    <DhqghnAdminGuard minRole="editor">
      {(actor) => <SubjectsManager actorRole={actor.role} />}
    </DhqghnAdminGuard>
  )
}
