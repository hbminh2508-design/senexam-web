'use client'

import React, { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { ECO_MODE_CHANGED_EVENT, isEcoModeActive } from './MobileBatteryManager'

interface ParticleNode {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  baseAlpha: number
  colorIdx: number
}

/**
 * ==============================================================================
 * SEN CANVAS ENGINE (UNIVERSAL LIGHTWEIGHT 2D GRAPHICS CORE)
 * Thay thế hoàn toàn kiến trúc DOM gradient blobs cồng kềnh trên toàn bộ 91 trang.
 * Tự động đồng bộ màu theo route (Auth, Dashboard, Exams, Home, SEB).
 * Tự động ngắt requestAnimationFrame khi ẩn tab, tiết kiệm 100% RAM & pin thiết bị.
 * ==============================================================================
 */
export default function GlobalCanvasEngine() {
  const pathname = usePathname() || '/'
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [isDark, setIsDark] = useState(false)
  const [ecoMode, setEcoMode] = useState(false)

  // Theo dõi chế độ Sáng / Tối từ document.documentElement
  useEffect(() => {
    const checkDark = () => {
      setIsDark(document.documentElement.classList.contains('dark'))
    }
    checkDark()
    setEcoMode(isEcoModeActive())

    const onEcoChange = (e: Event) => {
      const enabled = (e as CustomEvent<{ enabled?: boolean }>)?.detail?.enabled
      setEcoMode(typeof enabled === 'boolean' ? enabled : isEcoModeActive())
    }
    window.addEventListener(ECO_MODE_CHANGED_EVENT, onEcoChange)

    const observer = new MutationObserver(checkDark)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => {
      window.removeEventListener(ECO_MODE_CHANGED_EVENT, onEcoChange)
      observer.disconnect()
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    let animId: number | undefined
    let startTimer: ReturnType<typeof setTimeout> | undefined
    let idleId: number | undefined
    let disposed = false
    let isTabVisible = !document.hidden

    const dpr = 1
    let width = (canvas.width = window.innerWidth * dpr)
    let height = (canvas.height = window.innerHeight * dpr)

    const isFepn = Boolean(
      pathname.startsWith('/baucu') ||
      pathname.startsWith('/fepn-') ||
      pathname.startsWith('/tsv-fepn') ||
      (typeof window !== 'undefined' &&
        (window.location.hostname.includes('fepn.') || window.location.hostname.includes('tsv.fepn.')))
    )

    const isInsideActiveExamRoom = Boolean(
      pathname.startsWith('/new-exams/') ||
      pathname.startsWith('/legacy-exams/') ||
      pathname.startsWith('/seb-exam/') ||
      pathname.startsWith('/vnu-test') ||
      pathname.startsWith('/university-exams/') ||
      pathname.startsWith('/exams/')
    )

    const prefersReducedMotion = typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const isMobileViewport = typeof window !== 'undefined' && window.innerWidth < 768

    if (isFepn || isInsideActiveExamRoom || prefersReducedMotion || ecoMode || isMobileViewport) {
      ctx.clearRect(0, 0, width, height)
      return
    }

    let resizeRafId: number | null = null
    const handleResize = () => {
      if (resizeRafId !== null) cancelAnimationFrame(resizeRafId)
      resizeRafId = requestAnimationFrame(() => {
        if (!canvas) return
        const newW = window.innerWidth * dpr
        const newH = window.innerHeight * dpr
        if (canvas.width !== newW) canvas.width = newW
        if (canvas.height !== newH) canvas.height = newH
        width = newW
        height = newH
      })
    }
    window.addEventListener('resize', handleResize, { passive: true })

    // Xác định bộ màu theo tuyến đường (Route-Aware Palette)
    const isAuth = pathname.includes('idp') || pathname.includes('login') || pathname.includes('sign') || pathname.includes('reset')
    const isExam = pathname.includes('exam') || pathname.includes('setup') || pathname.includes('seb')

    let colorPaletteDark: string[]
    let colorPaletteLight: string[]

    if (isAuth) {
      colorPaletteDark = ['rgba(99, 102, 241,', 'rgba(168, 85, 247,', 'rgba(251, 191, 36,']
      colorPaletteLight = ['rgba(79, 70, 229,', 'rgba(124, 58, 237,', 'rgba(217, 119, 6,']
    } else if (isExam) {
      colorPaletteDark = ['rgba(16, 185, 129,', 'rgba(56, 189, 248,', 'rgba(99, 102, 241,']
      colorPaletteLight = ['rgba(5, 150, 105,', 'rgba(2, 132, 199,', 'rgba(79, 70, 229,']
    } else {
      colorPaletteDark = ['rgba(56, 189, 248,', 'rgba(99, 102, 241,', 'rgba(244, 63, 94,', 'rgba(251, 191, 36,']
      colorPaletteLight = ['rgba(2, 132, 199,', 'rgba(79, 70, 229,', 'rgba(225, 29, 72,', 'rgba(217, 119, 6,']
    }

    // Khởi tạo các hạt nút mạng tối ưu (12 - 24 hạt, ~30fps, DPR = 1)
    const particleCount = Math.min(24, Math.max(12, Math.floor((window.innerWidth * window.innerHeight) / 55000)))
    const particles: ParticleNode[] = []

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        radius: Math.random() * 1.6 + 1.2,
        baseAlpha: Math.random() * 0.25 + 0.12,
        colorIdx: Math.floor(Math.random() * colorPaletteDark.length),
      })
    }

    const minFrameMs = 33
    let lastTime = performance.now()
    let lastDraw = 0

    const render = (nowTime: number) => {
      if (disposed || !isTabVisible) return
      if (nowTime - lastDraw < minFrameMs) {
        animId = requestAnimationFrame(render)
        return
      }
      lastDraw = nowTime

      const dt = Math.min((nowTime - lastTime) / 1000, 0.1)
      lastTime = nowTime

      ctx.clearRect(0, 0, width, height)

      const colors = isDark ? colorPaletteDark : colorPaletteLight
      const maxDist = 130
      const maxDistSq = maxDist * maxDist

      // 1. Vẽ các sợi dây liên kết giữa các nốt (lọc khoảng cách bình phương trước khi căn bậc hai)
      ctx.lineWidth = 0.7
      for (let i = 0; i < particles.length; i++) {
        const p1 = particles[i]
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j]
          const dx = p1.x - p2.x
          const dy = p1.y - p2.y
          const distSq = dx * dx + dy * dy

          if (distSq < maxDistSq) {
            const dist = Math.sqrt(distSq)
            const alpha = (1 - dist / maxDist) * (isDark ? 0.14 : 0.08)
            ctx.strokeStyle = `${colors[p1.colorIdx]} ${alpha})`
            ctx.beginPath()
            ctx.moveTo(p1.x, p1.y)
            ctx.lineTo(p2.x, p2.y)
            ctx.stroke()
          }
        }
      }

      // 2. Cập nhật vị trí hạt và vẽ
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        p.x += p.vx * dt * 60
        p.y += p.vy * dt * 60

        if (p.x < 0) {
          p.x = 0
          p.vx *= -1
        } else if (p.x > width) {
          p.x = width
          p.vx *= -1
        }
        if (p.y < 0) {
          p.y = 0
          p.vy *= -1
        } else if (p.y > height) {
          p.y = height
          p.vy *= -1
        }

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
        ctx.fillStyle = `${colors[p.colorIdx]} ${p.baseAlpha})`
        ctx.fill()
      }

      animId = requestAnimationFrame(render)
    }

    const handleVisibility = () => {
      isTabVisible = !document.hidden
      if (isTabVisible && !disposed) {
        lastTime = performance.now()
        animId = requestAnimationFrame(render)
      } else if (animId !== undefined) {
        cancelAnimationFrame(animId)
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)

    const startLoop = () => {
      if (disposed || !isTabVisible) return
      lastTime = performance.now()
      animId = requestAnimationFrame(render)
    }

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(startLoop, { timeout: 350 })
    } else {
      startTimer = setTimeout(startLoop, 300)
    }

    return () => {
      disposed = true
      if (animId !== undefined) cancelAnimationFrame(animId)
      if (resizeRafId !== null) cancelAnimationFrame(resizeRafId)
      if (startTimer) clearTimeout(startTimer)
      if (idleId !== undefined && typeof window !== 'undefined' && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleId)
      }
      window.removeEventListener('resize', handleResize)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [pathname, isDark, ecoMode])

  const isFepn = Boolean(
    pathname.startsWith('/baucu') ||
    pathname.startsWith('/fepn-') ||
    pathname.startsWith('/tsv-fepn')
  )

  if (isFepn) return null

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 w-full h-full z-0 transition-opacity duration-1000"
      style={{ opacity: isDark ? 0.85 : 0.65 }}
      aria-hidden="true"
    />
  )
}
