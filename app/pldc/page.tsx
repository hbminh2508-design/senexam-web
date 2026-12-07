'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'

export default function StudyLawPage() {
  const router = useRouter()
  const [legacyMode, setLegacyMode] = useState(false)
  const [html, setHtml] = useState('')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('legacy') === '1') {
      setLegacyMode(true)
      return
    }
    router.replace('/dhqghn-dashboard/theory/pldc')
  }, [router])

  useEffect(() => {
    if (!legacyMode) return
    const controller = new AbortController()

    async function load() {
      setHtml('')
      setError('')
      try {
        const { data } = await supabase.auth.getSession()
        if (controller.signal.aborted) return

        const token = data.session?.access_token
        const response = await fetch('/api/pldc', {
          cache: 'no-store',
          headers: token ? { Authorization: 'Bearer ' + token } : {},
          signal: controller.signal,
        })

        if (response.status === 401) {
          window.location.replace('/new-idp?returnUrl=%2Fpldc')
          return
        }
        if (!response.ok) throw new Error('Chưa tải được học liệu PLĐC.')
        const document = await response.text()
        if (!controller.signal.aborted) setHtml(document)
      } catch {
        if (!controller.signal.aborted) {
          setError('Chưa tải được học liệu PLĐC. Vui lòng thử lại.')
        }
      }
    }

    void load()
    return () => controller.abort()
  }, [attempt, legacyMode])

  if (!legacyMode) {
    return (
      <main style={{ margin: '2rem auto', maxWidth: '44rem', padding: '1rem' }}>
        <h1>Đang chuyển hướng sang ĐHQGHN Dashboard…</h1>
        <p role="status">
          Học phần Nhà nước và Pháp luật đại cương đã được tích hợp vào ĐHQGHN Dashboard.
        </p>
      </main>
    )
  }

  if (html) {
    return (
      <iframe
        title="Ôn tập Nhà nước và Pháp luật đại cương"
        srcDoc={html}
        style={{ display: 'block', width: '100%', height: '100dvh', border: 0 }}
      />
    )
  }

  return (
    <main style={{ margin: '2rem auto', maxWidth: '44rem', padding: '1rem' }}>
      <h1>Ôn tập Nhà nước và Pháp luật đại cương</h1>
      <p role="status">{error || 'Đang tải học liệu…'}</p>
      {error && <button onClick={() => setAttempt(value => value + 1)}>Thử lại</button>}
    </main>
  )
}
