'use client'

import { useEffect, useState } from 'react'
import { isChatHistoryUnlocked } from '@/lib/senChatStorage'

export default function ChatHistoryVaultControls({ userId }: { userId: string }) {
  const [ready, setReady] = useState(() => isChatHistoryUnlocked(userId))
  useEffect(() => {
    const refresh = () => setReady(isChatHistoryUnlocked(userId))
    window.addEventListener('sen-chat-history-change', refresh)
    return () => window.removeEventListener('sen-chat-history-change', refresh)
  }, [userId])
  return <section className="space-y-2 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
    <h4 className="text-sm font-bold">Mã PIN lịch sử Sen Chat</h4>
    <p className="text-sm">{ready ? 'Đã mở khóa đồng bộ lịch sử.' : 'Lịch sử đang khóa. Tin nhắn mới chỉ hiển thị tạm.'}</p>
    {!ready && <button type="button" className="mr-3 text-sm text-sky-600 underline"
      onClick={() => window.dispatchEvent(new Event('sen-chat-open-history-pin'))}>Nhập mã PIN 6 số</button>}
    <a className="text-sm text-sky-600 underline" href="/new-change-password?tab=sen-chat-pin">Quên mã PIN Sen Chat</a>
  </section>
}
