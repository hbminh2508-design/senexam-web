'use client'

import React, { useEffect, useState } from 'react'
import { Database, CheckCircle2, X } from 'lucide-react'
import { dhqghnFetch, type DhqghnActorClient } from './dhqghnClient'

const LEGACY_KEY = 'nnpl.study.v1'

export default function PldcLegacyImporter({ actor }: { actor: DhqghnActorClient | null }) {
  const [hasLegacyData, setHasLegacyData] = useState(false)
  const [importing, setImporting] = useState(false)
  const [resultMsg, setResultMsg] = useState('')
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    if (!actor?.id || typeof window === 'undefined') {
      setHasLegacyData(false)
      return
    }
    try {
      const migratedFlag = localStorage.getItem(`${LEGACY_KEY}.migrated_for_${actor.id}`)
      if (migratedFlag) {
        setHasLegacyData(false)
        return
      }
      const raw = localStorage.getItem(LEGACY_KEY)
      if (!raw) {
        setHasLegacyData(false)
        return
      }
      const parsed = JSON.parse(raw)
      const hasContent =
        (parsed?.history && parsed.history.length > 0) ||
        (parsed?.theoryRead && Object.keys(parsed.theoryRead).length > 0) ||
        (parsed?.theoryMarks && Object.keys(parsed.theoryMarks).length > 0)
      setHasLegacyData(Boolean(hasContent))
    } catch {
      setHasLegacyData(false)
    }
  }, [actor?.id])

  const handleImport = async () => {
    if (!actor?.id || importing) return
    setImporting(true)
    setResultMsg('')
    try {
      const raw = localStorage.getItem(LEGACY_KEY)
      const parsed = raw ? JSON.parse(raw) : {}
      const res = await dhqghnFetch('/api/dhqghn/me/import-legacy-pldc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          theoryRead: parsed.theoryRead || {},
          theoryMarks: parsed.theoryMarks || {},
          history: parsed.history || [],
        }),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok || !d.success) {
        throw new Error(d.error || 'Đồng bộ dữ liệu PLĐC cũ thất bại')
      }
      // Chỉ đánh dấu đã đồng bộ SAU KHI xác nhận backend thành công; giữ nguyên bản sao cũ trên trình duyệt để an toàn
      localStorage.setItem(`${LEGACY_KEY}.migrated_for_${actor.id}`, new Date().toISOString())
      setResultMsg(
        `Đã đồng bộ ${d.importedProgress} bài đã đọc, ${d.importedHighlights} highlight và ${d.importedAttempts} lượt làm bài vào tài khoản.`
      )
      setTimeout(() => setHasLegacyData(false), 4500)
    } catch (e: any) {
      setResultMsg(e?.message || 'Lỗi đồng bộ dữ liệu cũ')
    } finally {
      setImporting(false)
    }
  }

  if (!hasLegacyData || dismissed) return null

  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-4 py-3 text-xs">
      <div className="flex items-start gap-2.5">
        <Database className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <div className="font-bold text-slate-900 dark:text-white">
            Phát hiện tiến độ học tập PLĐC cũ trên trình duyệt này
          </div>
          <p className="text-slate-600 dark:text-slate-300 mt-0.5">
            {resultMsg ||
              'Bạn có thể đồng bộ bài đã đọc, highlight cá nhân và lịch sử câu hỏi cũ vào tài khoản ĐHQGHN Dashboard mà không ghi đè dữ liệu mới.'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {resultMsg ? (
          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" /> Hoàn tất
          </span>
        ) : (
          <button
            type="button"
            disabled={importing}
            onClick={handleImport}
            className="rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-3 py-1.5 font-semibold text-white"
          >
            {importing ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}
          </button>
        )}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Đóng thông báo đồng bộ"
          className="rounded p-1 text-slate-400 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
