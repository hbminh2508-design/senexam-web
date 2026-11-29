'use client'

import { useEffect, useState } from 'react'
import { getHistoryVaultKey, unlockHistoryVault } from '@/lib/senChatHistoryVault'
import { chatRequest } from '@/lib/senChatBrowser'

export default function ChatHistoryVaultControls({ userId }: { userId: string }) {
  const [ready, setReady] = useState(false)
  const [legacyMode, setLegacyMode] = useState(false)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  useEffect(() => {
    let active = true
    void chatRequest<{ enabled: boolean }>('history-pin', undefined, 'GET', userId)
      .then((result) => { if (active) setLegacyMode(!result.enabled) }).catch(() => {})
    void getHistoryVaultKey(userId).then((key) => { if (active) setReady(Boolean(key)) }).catch(() => {})
    const update = (event: Event) => setStatus((event as CustomEvent<string>).detail)
    window.addEventListener('sen-chat-history-status', update)
    return () => { active = false; window.removeEventListener('sen-chat-history-status', update) }
  }, [userId])
  if (!legacyMode) return <a className="text-sm text-sky-600 underline" href="/new-change-password?tab=sen-chat-pin">Đặt lại mã PIN Sen Chat</a>
  return <section className="space-y-2 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
    <h4 className="text-sm font-bold">Đồng bộ lịch sử mã hóa</h4>
    <p className="text-xs text-slate-500">Dùng cùng mật khẩu khôi phục riêng trên từng thiết bị. Sau khi mở khóa, Sen Chat tự sao lưu và tải lịch sử.</p>
    {!ready && <div className="flex flex-wrap items-center gap-2">
      <input type="password" autoComplete="off" minLength={12} value={password} onChange={(event) => setPassword(event.target.value)}
        aria-label="Mật khẩu khôi phục lịch sử" placeholder="Ít nhất 12 ký tự" className="min-h-10 min-w-0 flex-1 rounded-xl border border-slate-300 bg-transparent px-3 text-sm" />
      <button type="button" disabled={busy || password.length < 12} className="rounded-xl bg-sky-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
        onClick={async () => {
          setBusy(true)
          try {
            await unlockHistoryVault(userId, password, true)
            setPassword('')
            setReady(true)
            setStatus('Đang đồng bộ lịch sử…')
          } catch (error) {
            setStatus(error instanceof Error ? error.message : 'Không thể mở kho lịch sử.')
          } finally { setBusy(false) }
        }}>{busy ? 'Đang mở khóa…' : 'Bật đồng bộ'}</button>
    </div>}
    {(status || ready) && <p role="status" className="text-xs text-sky-700 dark:text-sky-300">{status || 'Đã bật trên thiết bị này.'}</p>}
  </section>
}
