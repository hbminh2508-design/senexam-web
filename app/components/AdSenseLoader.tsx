'use client'

import { useEffect } from 'react'

const ADSENSE_SRC =
  'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7774417042006604'

export default function AdSenseLoader() {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return

    let cancelled = false
    let idleId: number | undefined
    let fallbackTimer: ReturnType<typeof setTimeout> | undefined

    const inject = () => {
      if (cancelled) return
      if (document.querySelector('script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]')) {
        return
      }
      const script = document.createElement('script')
      script.async = true
      script.src = ADSENSE_SRC
      script.crossOrigin = 'anonymous'
      document.head.appendChild(script)
    }

    const scheduleInject = () => {
      if (cancelled) return
      if ('requestIdleCallback' in window) {
        idleId = window.requestIdleCallback(inject, { timeout: 2000 })
      } else {
        fallbackTimer = setTimeout(inject, 1500)
      }
    }

    if (document.readyState === 'complete') {
      scheduleInject()
    } else {
      window.addEventListener('load', scheduleInject, { once: true })
    }

    return () => {
      cancelled = true
      window.removeEventListener('load', scheduleInject)
      if (fallbackTimer) clearTimeout(fallbackTimer)
      if (idleId !== undefined && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleId)
      }
    }
  }, [])

  return null
}
