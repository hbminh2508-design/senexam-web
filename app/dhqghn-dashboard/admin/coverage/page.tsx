'use client'

import React, { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { Grid3X3, AlertTriangle, CheckCircle2, Flame, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react'
import DhqghnAdminGuard from '@/components/dhqghn/DhqghnAdminGuard'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'

function CoverageMatrixWorkspace() {
  const [subjects, setSubjects] = useState<any[]>([])
  const [subjectId, setSubjectId] = useState('')
  const [units, setUnits] = useState<any[]>([])
  const [rows, setRows] = useState<any[]>([])
  const [alerts, setAlerts] = useState<any[]>([])
  const [unitFilter, setUnitFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'alerts' | 'verified' | 'complete'>('all')
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const loadCoverage = async (targetSubjectId?: string) => {
    setLoading(true)
    const qs = targetSubjectId ? `?subjectId=${encodeURIComponent(targetSubjectId)}` : ''
    const res = await dhqghnFetch(`/api/dhqghn/admin/coverage${qs}`).then((r) => r.json())
    if (res.success) {
      setSubjects(res.subjects || [])
      if (!targetSubjectId && res.activeSubjectId) setSubjectId(res.activeSubjectId)
      setUnits(res.units || [])
      setRows(res.rows || [])
      setAlerts(res.alerts || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    loadCoverage()
  }, [])

  const alertKuIds = useMemo(() => new Set(alerts.map((a) => a.knowledgeUnitId)), [alerts])

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (unitFilter && r.unit_id !== unitFilter) return false
      const totalQs = (r.rememberCount || 0) + (r.understandCount || 0) + (r.applyCount || 0)
      if (statusFilter === 'alerts' && !alertKuIds.has(r.id)) return false
      if (statusFilter === 'verified' && r.verification_status !== 'verified') return false
      if (statusFilter === 'complete' && (totalQs === 0 || !r.hasTheory || alertKuIds.has(r.id))) return false
      return true
    })
  }, [rows, unitFilter, statusFilter, alertKuIds])

  const handleToggleTrap = async (kuId: string, nextVal: boolean) => {
    setRows((prev) => prev.map((r) => (r.id === kuId ? { ...r, is_trap_prone: nextVal } : r)))
    await dhqghnFetch('/api/dhqghn/admin/coverage', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: kuId, isTrapProne: nextVal }),
    })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Grid3X3 className="h-5 w-5 text-blue-600" />
            <span>Ma trận bao phủ Lý thuyết × Câu hỏi × Đề kiểm tra × Căn cứ luật</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Phát hiện đơn vị kiến thức thiếu câu hỏi ôn tập, thiếu đối chiếu luật hoặc chưa xuất hiện trong đề thi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          >
            <option value="">Tất cả Bài học</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.title}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          >
            <option value="all">Tất cả trạng thái ({rows.length})</option>
            <option value="alerts">Đang có cảnh báo ({alerts.length})</option>
            <option value="complete">Đủ bao phủ</option>
            <option value="verified">Đã kiểm chứng</option>
          </select>

          <select
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value)
              loadCoverage(e.target.value)
            }}
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.short_name} — {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Coverage Gap Alerts (Preserved Strictly for Admin) */}
      {alerts.length > 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/30 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              <span>Phát hiện {alerts.length} cảnh báo hổng bao phủ kiến thức</span>
            </span>
            <Link href="/dhqghn-dashboard/admin/exercise" className="text-blue-700 dark:text-blue-300 hover:underline">
              Đi tới quản trị câu hỏi →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {alerts.map((a: any, idx: number) => (
              <span
                key={idx}
                className="rounded-md border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] text-amber-900 dark:text-amber-200"
              >
                {a.title}: <strong>{Array.isArray(a.issues) ? a.issues.join(' • ') : ''}</strong>
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/30 p-3.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>Hiện tại không có cảnh báo thiếu bao phủ nào trên các bài đã xuất bản (0/{rows.length}).</span>
        </div>
      )}

      {/* Matrix Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        {loading ? (
          <div className="h-48 animate-pulse bg-slate-100 dark:bg-slate-800" />
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-[11px] uppercase text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3">Đơn vị kiến thức</th>
                <th className="px-3 py-3 text-center">Lý thuyết</th>
                <th className="px-3 py-3 text-center">Nhận biết / Hiểu / Vận dụng</th>
                <th className="px-3 py-3 text-center">Căn cứ luật</th>
                <th className="px-3 py-3 text-center">Dễ bẫy</th>
                <th className="px-3 py-3 text-center">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRows.map((row) => {
                const totalQs = (row.rememberCount || 0) + (row.understandCount || 0) + (row.applyCount || 0)
                const isExpanded = expandedRowId === row.id
                return (
                  <React.Fragment key={row.id}>
                    <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setExpandedRowId(isExpanded ? null : row.id)}
                            className="rounded border border-slate-200 dark:border-slate-700 p-0.5 text-slate-500 hover:text-blue-600"
                            title="Xem danh sách câu hỏi liên kết"
                          >
                            {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          </button>
                          <div>
                            <div>{row.title}</div>
                            <div className="text-[11px] text-slate-400">{row.unitTitle || row.slug}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <Link href="/dhqghn-dashboard/admin/theory" className="text-blue-600 hover:underline font-medium">
                          {row.hasTheory ? 'Có' : 'Bổ sung'}
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span
                          className={`inline-block rounded px-2 py-0.5 font-semibold ${
                            totalQs === 0
                              ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                              : 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                          }`}
                        >
                          {totalQs} ({row.rememberCount || 0}/{row.understandCount || 0}/{row.applyCount || 0})
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <Link href="/dhqghn-dashboard/admin/legal-documents" className="text-sky-600 hover:underline">
                          {row.legalCount || 0}
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleTrap(row.id, !row.is_trap_prone)}
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
                            row.is_trap_prone
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                          }`}
                        >
                          <Flame className="h-3 w-3" />
                          <span>{row.is_trap_prone ? 'Hay bẫy' : 'Thường'}</span>
                        </button>
                      </td>
                      <td className="px-3 py-3 text-center">
                        {totalQs > 0 && row.hasTheory && !alertKuIds.has(row.id) ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Đủ phủ
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                            <AlertTriangle className="h-3.5 w-3.5" /> Thiếu
                          </span>
                        )}
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-slate-50/80 dark:bg-slate-800/30">
                        <td colSpan={6} className="px-6 py-3 space-y-2">
                          <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
                            <span>Câu hỏi đang liên kết ({row.linkedQuestions?.length || 0})</span>
                            <Link href="/dhqghn-dashboard/admin/exercise" className="inline-flex items-center gap-1 text-blue-600 hover:underline">
                              Thêm/Sửa câu hỏi <ExternalLink className="h-3 w-3" />
                            </Link>
                          </div>
                          {(row.linkedQuestions || []).length === 0 ? (
                            <p className="text-[11px] text-rose-600">Chưa có câu hỏi nào gắn với đơn vị kiến thức này.</p>
                          ) : (
                            <div className="space-y-1 max-h-48 overflow-y-auto">
                              {row.linkedQuestions.map((lq: any) => (
                                <div key={lq.id} className="flex items-center justify-between gap-2 text-[11px] border-b border-slate-200/60 dark:border-slate-700/60 pb-1">
                                  <span className="truncate text-slate-700 dark:text-slate-200">{lq.stem_md}</span>
                                  <span className="shrink-0 rounded bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 uppercase font-semibold">
                                    {lq.cognitive_level}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

export default function DhqghnAdminCoveragePage() {
  return (
    <DhqghnAdminGuard>
      {() => <CoverageMatrixWorkspace />}
    </DhqghnAdminGuard>
  )
}
