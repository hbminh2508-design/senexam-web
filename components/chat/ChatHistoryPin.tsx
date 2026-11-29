'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { chatRequest } from '@/lib/senChatBrowser'
import { getHistoryVaultKey, unlockHistoryVault } from '@/lib/senChatHistoryVault'

type Status = { enabled: boolean; configured: boolean; legacy: boolean }
const field = 'w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 dark:border-slate-600'
const skippedLogins = new Set<string>()

export function clearHistoryPinChoice(loginId: string) {
  skippedLogins.delete(loginId)
}

export default function ChatHistoryPin({ userId, sessionId, reset = false }: { userId: string; sessionId?: string; reset?: boolean }) {
  const loginId = sessionId || userId
  const [ready, setReady] = useState(false)
  const [skipped, setSkipped] = useState(() => !reset && skippedLogins.has(loginId))
  const [status, setStatus] = useState<Status>()
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (reset) return
    const reopen = () => {
      skippedLogins.delete(loginId)
      setSkipped(false)
    }
    window.addEventListener('sen-chat-open-history-pin', reopen)
    return () => window.removeEventListener('sen-chat-open-history-pin', reopen)
  }, [reset, loginId])

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        if (!reset && await getHistoryVaultKey(userId)) {
          if (active) setReady(true)
          return
        }
        const next = await chatRequest<Status>('history-pin', undefined, 'GET', userId)
        if (active) setStatus(next)
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Chưa thể tải thiết lập PIN.')
      }
    })()
    return () => { active = false }
  }, [userId, reset, retry])

  if (ready) return reset ? <p role="status">Đã đặt PIN mới. <a className="underline" href="/chat">Mở Sen Chat</a></p> : null
  if (skipped) return null
  const action = reset ? 'reset' : status?.configured ? 'unlock' : 'setup'
  const form = <form className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-5 text-slate-900 shadow-lg dark:bg-slate-900 dark:text-white"
    onSubmit={async (event) => {
      event.preventDefault()
      if (busy || !status) return
      setBusy(true)
      setError('')
      try {
        const result = await chatRequest<{ secret: string }>('history-pin', {
          action, pin, confirm, ...(reset ? { password } : status.legacy ? { legacy: password } : {}),
        }, 'POST', userId)
        if (!reset) await unlockHistoryVault(userId, result.secret, sessionId)
        skippedLogins.delete(loginId)
        setPin('')
        setConfirm('')
        setPassword('')
        setReady(true)
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Chưa thể lưu thiết lập PIN.')
      } finally { setBusy(false) }
    }}>
    <h2 className="text-lg font-bold">{reset ? 'Đặt lại mã PIN Sen Chat' : action === 'unlock' ? 'Nhập mã PIN 6 số' : 'Thiết lập mã PIN 6 số'}</h2>
    {status && !(reset && !status.configured) && <>
      <p className="text-sm text-slate-600 dark:text-slate-300">Mã PIN bảo vệ lịch sử đồng bộ. Thiết bị ghi nhớ trạng thái mở khóa đến lần đăng nhập tiếp theo.</p>
      {(reset || status.legacy) && <label className="block text-sm">{reset ? 'Mật khẩu tài khoản SenExam' : 'Mật khẩu đồng bộ cũ'}
        <input className={field} required type="password" autoComplete={reset ? 'current-password' : 'off'} value={password} onChange={(event) => setPassword(event.target.value)} />
      </label>}
      <label className="block text-sm">{action === 'unlock' ? 'Mã PIN' : 'Mã PIN mới'}
        <input className={field} required type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off"
          value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, ''))} />
      </label>
      {action !== 'unlock' && <label className="block text-sm">Nhập lại mã PIN
        <input className={field} required type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off"
          value={confirm} onChange={(event) => setConfirm(event.target.value.replace(/\D/g, ''))} />
      </label>}
      <button type="submit" disabled={busy || pin.length !== 6 || (action !== 'unlock' && pin !== confirm)}
        className="rounded-lg bg-blue-700 px-4 py-2 font-bold text-white disabled:opacity-50">{busy ? 'Đang xử lý…' : action === 'unlock' ? 'Mở khóa' : 'Lưu mã PIN'}</button>
    </>}
    {reset && status && !status.configured && <p>Bạn có thể tạo mã PIN khi mở <a className="underline" href="/chat">Sen Chat</a>.</p>}
    {!status && !error && <p role="status">Đang tải thiết lập PIN…</p>}
    {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    {error && !status && <button type="button" className="underline" onClick={() => { setError(''); setRetry(retry + 1) }}>Thử lại</button>}
    {!reset && <div className="space-y-1">
      <button type="button" disabled={busy} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold"
        onClick={() => { skippedLogins.add(loginId); setPin(''); setConfirm(''); setPassword(''); setSkipped(true) }}>
        Tiếp tục mà không lưu lịch sử
      </button>
      <p className="text-xs text-slate-600 dark:text-slate-300">Tin nhắn trên thiết bị này chỉ hiển thị tạm. Chúng biến mất khi tải lại trang, đăng xuất hoặc mở khóa lịch sử.</p>
    </div>}
    {!reset && <a className="block text-sm text-blue-700 underline dark:text-blue-300" href="/new-change-password?tab=sen-chat-pin">Quên mã PIN Sen Chat</a>}
  </form>
  return reset ? form : createPortal(<div role="dialog" aria-modal="true" aria-label="Mã PIN Sen Chat"
    className="fixed inset-0 z-[2147483000] grid place-items-center overflow-auto bg-slate-950/55 p-4 backdrop-blur-sm">{form}</div>, document.body)
}
