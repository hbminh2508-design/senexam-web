'use client'

import { supabase } from '@/lib/supabaseClient'
import type { VnuRole } from '@/lib/dhqghnUtils'

export interface DhqghnActorClient {
  id: string
  email: string
  fullName: string
  avatarUrl: string
  role: VnuRole
}

export async function getDhqghnToken(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession()
    if (data?.session?.access_token) return data.session.access_token
    const { data: refreshed } = await supabase.auth.refreshSession()
    return refreshed?.session?.access_token || null
  } catch {
    return null
  }
}

export async function dhqghnFetch(url: string, init: RequestInit = {}) {
  const token = await getDhqghnToken()
  const headers = new Headers(init.headers || {})
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  return fetch(url, { ...init, headers })
}
