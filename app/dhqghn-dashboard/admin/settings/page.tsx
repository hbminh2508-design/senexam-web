'use client'

import React, { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import DhqghnAdminGuard from '@/components/dhqghn/DhqghnAdminGuard'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'

function SystemSettingsPanel() {
  const [showComingSoon, setShowComingSoon] = useState(true)
  const [noticeText, setNoticeText] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    dhqghnFetch('/api/dhqghn/admin/settings')
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          for (const row of d.settings || []) {
            if (row.key === 'show_coming_soon') {
              setShowComingSoon(row.value_json?.enabled !== false)
            } else if (row.key === 'portal_notice') {
              setNoticeText(row.value_json?.text || '')
            }
          }
        }
      })
  }, [])

  const saveAll = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg('')
    await Promise.all([
      dhqghnFetch('/api/dhqghn/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'show_coming_soon', valueJson: { enabled: showComingSoon } }),
      }),
      dhqghnFetch('/api/dhqghn/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'portal_notice', valueJson: { text: noticeText } }),
      }),
    ])
    setMsg('Đã lưu cấu hình hệ thống ĐHQGHN Dashboard')
  }

  return (
    <form
      onSubmit={saveAll}
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5 max-w-2xl"
    >
      <h2 className="text-base font-bold text-slate-900 dark:text-white">
        Cấu hình hệ thống ĐHQGHN Dashboard
      </h2>

      {msg && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-950/40 px-4 py-2 text-xs font-medium text-blue-700">
          {msg}
        </div>
      )}

      <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-200">
        <input
          type="checkbox"
          checked={showComingSoon}
          onChange={(e) => setShowComingSoon(e.target.checked)}
        />
        <span>Hiển thị các học phần ở trạng thái Coming soon ngoài trang Tổng quan</span>
      </label>

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Thông báo / Lưu ý nhận diện cổng học liệu
        </label>
        <textarea
          rows={3}
          value={noticeText}
          onChange={(e) => setNoticeText(e.target.value)}
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs"
        />
      </div>

      <button
        type="submit"
        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
      >
        <Save className="h-3.5 w-3.5" /> Lưu cấu hình
      </button>
    </form>
  )
}

export default function DhqghnAdminSettingsPage() {
  return <DhqghnAdminGuard minRole="super_admin">{() => <SystemSettingsPanel />}</DhqghnAdminGuard>
}
