'use client'

import { useRef } from 'react'
import type { TouchEvent } from 'react'

const replyThreshold = 52

export function useSenChatSwipeReply() {
  const start = useRef<{ x: number; y: number; id: number; row: HTMLElement } | null>(null)
  const cancel = () => {
    const row = start.current?.row
    start.current = null
    if (!row) return
    delete row.dataset.swipeTracking
    delete row.dataset.swipeReady
    row.style.removeProperty('--swipe-reply-offset')
    row.style.removeProperty('--swipe-reply-opacity')
  }
  return {
    start(event: TouchEvent<HTMLElement>) {
      cancel()
      const touch = event.touches[0]
      start.current = event.touches.length === 1 && touch
        ? { x: touch.clientX, y: touch.clientY, id: touch.identifier, row: event.currentTarget } : null
    },
    move(event: TouchEvent<HTMLElement>) {
      const origin = start.current
      if (!origin) return
      const touch = event.touches[0]
      if (event.touches.length !== 1 || touch.identifier !== origin.id) { cancel(); return }
      const x = touch.clientX - origin.x
      const y = Math.abs(touch.clientY - origin.y)
      if (y > 10 && y > Math.abs(x)) { cancel(); return }
      const offset = x > y * 1.8 && y < 45 ? Math.max(0, Math.min(x - 8, 64)) : 0
      origin.row.dataset.swipeTracking = ''
      if (x >= replyThreshold && offset > 0) origin.row.dataset.swipeReady = ''
      else delete origin.row.dataset.swipeReady
      origin.row.style.setProperty('--swipe-reply-offset', offset + 'px')
      origin.row.style.setProperty('--swipe-reply-opacity', String(Math.min(1, offset / 38)))
    },
    finish(event: TouchEvent<HTMLElement>, reply: () => void) {
      const origin = start.current
      cancel()
      if (!origin || event.touches.length) return
      const touch = Array.from(event.changedTouches).find((entry) => entry.identifier === origin.id)
      if (!touch) return
      const x = touch.clientX - origin.x
      const y = Math.abs(touch.clientY - origin.y)
      if (x >= replyThreshold && x > y * 1.8 && y < 45) {
        if (event.cancelable) event.preventDefault()
        reply()
      }
    },
    cancel,
  }
}
