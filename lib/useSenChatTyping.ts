'use client'

import { useEffect, useRef, useState } from 'react'
import { chatRequest } from './senChatBrowser'
import { senChatAccountKey } from './senChatAccount.mjs'
import type { SenChatConversation } from './senChatStorage'

const eventName = 'sen-chat-typing-setting'
export function senChatTypingEnabled() {
  const key = senChatAccountKey('send-typing')
  return !!key && typeof localStorage !== 'undefined' && localStorage.getItem(key) !== 'off'
}
export function setSenChatTypingEnabled(enabled: boolean) {
  const key = senChatAccountKey('send-typing')
  if (key) localStorage.setItem(key, enabled ? 'on' : 'off')
  window.dispatchEvent(new Event(eventName))
}

export function useSenChatTyping(userId: string | undefined, conversation: SenChatConversation | undefined | null, text: string) {
  const [count, setCount] = useState(0)
  const [enabled, setEnabled] = useState(false)
  const last = useRef(0)
  const prevPathRef = useRef('')
  const path = conversation && conversation.partnerId !== 'senai-studio'
    ? 'typing?room=' + encodeURIComponent(conversation.isGroup ? conversation.id : conversation.partnerId) + '&group=' + (conversation.isGroup ? '1' : '0') : ''

  useEffect(() => {
    const refresh = () => setEnabled(senChatTypingEnabled())
    refresh()
    window.addEventListener(eventName, refresh)
    return () => window.removeEventListener(eventName, refresh)
  }, [userId])

  useEffect(() => {
    setCount(0)
    last.current = 0
    if (!userId || !path) return
    let active = true
    let stopped = false
    let errorStreak = 0
    let timer: ReturnType<typeof setTimeout>
    const read = async () => {
      let nextDelay = 2300
      if (document.visibilityState === 'visible' && navigator.onLine) {
        try {
          const result = await chatRequest<{ count: number }>(path, undefined, 'GET', userId)
          errorStreak = 0
          if (active) setCount(result.count)
        } catch (err) {
          errorStreak = Math.min(errorStreak + 1, 4)
          const msg = err instanceof Error ? err.message : ''
          if (/401|403|Chưa đăng nhập|Không thể xác thực/i.test(msg)) {
            stopped = true
          } else {
            nextDelay = 2300 * (1 << errorStreak)
          }
          if (active) setCount(0)
        }
      }
      if (active && !stopped) timer = setTimeout(read, nextDelay)
    }
    void read()
    return () => {
      active = false
      clearTimeout(timer)
      if (last.current && navigator.onLine) void chatRequest(path, { typing: false }, 'POST', userId).catch(() => {})
    }
  }, [path, userId])

  useEffect(() => {
    if (!userId || !path) {
      prevPathRef.current = path
      return
    }
    if (prevPathRef.current !== path) {
      prevPathRef.current = path
      return
    }
    if (!enabled || !text.trim()) {
      if (last.current) {
        last.current = 0
        if (navigator.onLine) void chatRequest(path, { typing: false }, 'POST', userId).catch(() => {})
      }
      return
    }
    if (!navigator.onLine || Date.now() - last.current < 1600) return
    last.current = Date.now()
    void chatRequest(path, { typing: true }, 'POST', userId).catch(() => {})
  }, [enabled, path, text, userId])

  return count
}
