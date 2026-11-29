'use client'

import { useRef } from 'react'
import type { TouchEvent } from 'react'

export function useSenChatSwipeReply() {
  const start = useRef<{ x: number; y: number; id: number } | null>(null)
  return {
    start(event: TouchEvent) {
      const touch = event.touches[0]
      start.current = event.touches.length === 1 && touch
        ? { x: touch.clientX, y: touch.clientY, id: touch.identifier } : null
    },
    finish(event: TouchEvent, reply: () => void) {
      const origin = start.current
      start.current = null
      if (!origin || event.touches.length) return
      const touch = Array.from(event.changedTouches).find((entry) => entry.identifier === origin.id)
      if (!touch) return
      const x = touch.clientX - origin.x
      const y = Math.abs(touch.clientY - origin.y)
      if (x >= 52 && x > y * 1.8 && y < 45) reply()
    },
    cancel() { start.current = null },
  }
}
