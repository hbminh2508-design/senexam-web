'use client'

import { useLayoutEffect, useRef, type ReactNode } from 'react'

export default function ChatMobileViewport({ children }: { children: ReactNode }) {
  const frameRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const frame = frameRef.current
    const viewport = window.visualViewport
    if (!frame || !viewport) return

    let animationFrame = 0
    let watchUntil = 0
    let previousGeometry = ''

    const syncGeometry = () => {
      const layoutHeight = document.documentElement.clientHeight
      if (!layoutHeight || !viewport.height || Math.abs(viewport.scale - 1) > 0.01) return

      // Clamp stale Safari offsets to the layout viewport while the keyboard animates.
      const height = Math.min(layoutHeight, Math.floor(viewport.height))
      const top = Math.min(layoutHeight - height, Math.max(0, Math.round(viewport.offsetTop)))
      const keyboardOpen = layoutHeight - height > 100
      const geometry = `${top}:${height}:${keyboardOpen}`
      if (geometry === previousGeometry) return

      previousGeometry = geometry
      frame.style.setProperty('--sen-chat-viewport-top', `${top}px`)
      frame.style.setProperty('--sen-chat-viewport-height', `${height}px`)
      frame.toggleAttribute('data-sen-chat-keyboard-open', keyboardOpen)
    }

    const tick = (now: number) => {
      animationFrame = 0
      syncGeometry()
      if (now < watchUntil) animationFrame = requestAnimationFrame(tick)
    }

    const followKeyboard = () => {
      // Some iOS keyboard transitions report their new bounds before dispatching an event.
      watchUntil = performance.now() + 600
      syncGeometry()
      if (!animationFrame) animationFrame = requestAnimationFrame(tick)
    }

    syncGeometry()
    viewport.addEventListener('resize', syncGeometry)
    viewport.addEventListener('scroll', syncGeometry)
    window.addEventListener('resize', followKeyboard)
    window.addEventListener('scroll', syncGeometry, { passive: true })
    frame.addEventListener('focusin', followKeyboard)
    frame.addEventListener('focusout', followKeyboard)
    return () => {
      cancelAnimationFrame(animationFrame)
      viewport.removeEventListener('resize', syncGeometry)
      viewport.removeEventListener('scroll', syncGeometry)
      window.removeEventListener('resize', followKeyboard)
      window.removeEventListener('scroll', syncGeometry)
      frame.removeEventListener('focusin', followKeyboard)
      frame.removeEventListener('focusout', followKeyboard)
    }
  }, [])

  return (
    <div ref={frameRef} data-sen-mobile-chat-frame
      className="sen-mobile-chat-frame flex min-h-0 flex-col overflow-hidden border-x border-black/5 bg-slate-50 dark:border-white/5 dark:bg-slate-950">
      {children}
    </div>
  )
}
