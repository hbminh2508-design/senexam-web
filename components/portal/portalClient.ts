import { supabase } from '@/lib/supabaseClient'

interface CacheEntry {
  data: any
  ts: number
}

const memoryCache = new Map<string, CacheEntry>()
const DEFAULT_TTL_MS = 60_000

export function portalGetCached<T = any>(url: string, maxAgeMs = DEFAULT_TTL_MS): T | null {
  const entry = memoryCache.get(url)
  if (!entry) return null
  if (maxAgeMs > 0 && Date.now() - entry.ts > maxAgeMs) return entry.data as T
  return entry.data as T
}

export function portalIsFresh(url: string, maxAgeMs = DEFAULT_TTL_MS): boolean {
  const entry = memoryCache.get(url)
  return Boolean(entry && Date.now() - entry.ts <= maxAgeMs)
}

export function portalSetCache(url: string, data: any) {
  memoryCache.set(url, { data, ts: Date.now() })
}

export function portalInvalidateCache(prefix?: string) {
  if (!prefix) {
    memoryCache.clear()
    return
  }
  for (const key of Array.from(memoryCache.keys())) {
    if (key.startsWith(prefix)) memoryCache.delete(key)
  }
}

export async function portalFetch<T = any>(
  url: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: T | null; error?: string; code?: string }> {
  const {
    data: { session },
  } = await supabase.auth.getSession()

  const headers = new Headers(options.headers || {})
  if (session?.access_token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${session.access_token}`)
  }
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const method = String(options.method || 'GET').toUpperCase()

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      cache: options.cache || 'no-store',
    })
    const json = await res.json().catch(() => null)
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: json,
        error: json?.error || `Yêu cầu thất bại (${res.status})`,
        code: json?.code,
      }
    }
    if (method === 'GET' && json) {
      portalSetCache(url, json)
    } else if (method !== 'GET') {
      portalInvalidateCache('/api/portal/')
    }
    return { ok: true, status: res.status, data: json }
  } catch (err: any) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: err?.message || 'Không thể kết nối máy chủ.',
    }
  }
}
