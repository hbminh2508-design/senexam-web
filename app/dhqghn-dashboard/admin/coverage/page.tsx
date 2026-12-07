'use client'

import React, { useEffect, useState } from 'react'
import { Grid3X3, AlertTriangle, CheckCircle2, Flame } from 'lucide-react'
import DhqghnAdminGuard from '@/components/dhqghn/DhqghnAdminGuard'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'

function CoverageMatrixWorkspace() {
  const [subjects, setSubjects] = useState<any[]>([])
  const [subjectId, setSubjectId] = useState('')
  const [rows, setRows] = useState<any[]>([])
  const [alerts, setAlerts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const loadCoverage = async (targetSubjectId?: string) => {
    setLoading(true)
    const qs = targetSubjectId ? `?subjectId=${encodeURIComponent(targetSubjectId)}` : ''
    const res = await dhqghnFetch(`/api/dhqghn/admin/coverage${qs}`).then((r) => r.json())
    if (res.success) {
      setSubjects(res.subjects || [])
      if (!targetSubjectId && res.activeSubjectId) setSubjectId(res.activeSubjectId)
      setRows(res.rows || [])
      setAlerts(res.alerts || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    loadCoverage()
  }, [])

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

      {/* Coverage Gap Alerts */}
      {alerts.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/30 p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            <span>Phát hiện {alerts.length} cảnh báo hổng bao phủ kiến thức</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {alerts.slice(0, 12).map((a: any, idx: number) => (
              <span
                key={idx}
                className="rounded-md border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] text-amber-900 dark:text-amber-200"
              >
                {a.title}: <strong>{Array.isArray(a.issues) ? a.issues.join(' • ') : ''}</strong>
              </span>
            ))}
          </div>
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
              {rows.map((row) => {
                const totalQs = (row.rememberCount || 0) + (row.understandCount || 0) + (row.applyCount || 0)
                return (
                  <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                      <div>{row.title}</div>
                      <div className="text-[11px] text-slate-400">{row.unitTitle || row.slug}</div>
                    </td>
                    <td className="px-3 py-3 text-center">{row.hasTheory ? 'Có' : 'Chưa'}</td>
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
                    <td className="px-3 py-3 text-center">{row.legalCount || 0}</td>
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
                      {totalQs > 0 && row.hasTheory ? (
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
