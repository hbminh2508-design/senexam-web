'use client'

import { getSenChatAccount, senChatAccountKey } from './senChatAccount.mjs'
import { chatRequest } from './senChatBrowser'
import { deleteSecureCryptoKey, getSecureCryptoKey, saveSecureCryptoKey } from './senChatSignalProtocol'
import { closeChatHistoryStorage, getLocalConversations, getLocalMessages, openChatHistoryStorage, restoreLegacySenChatHistory, saveLocalConversation, saveLocalMessages, type SenChatConversation, type SenChatMessage } from './senChatStorage'

type Envelope = { event_id: string; ciphertext: string; iv: string }
type VaultRecord = { conversation: SenChatConversation; message: SenChatMessage }
const encoder = new TextEncoder()
const decoder = new TextDecoder()
const configValue = 'sen-chat-history-v1'
const keys = new Map<string, CryptoKey>()
const flushers = new Map<string, () => Promise<void>>()
let login: { userId: string; sessionId: string; restoration?: Promise<void> } | null = null

const loginKey = (userId: string, sessionId: string) => `sen-chat-history-session:${userId}:${sessionId}`

export function bindHistoryVaultLogin(userId: string | undefined, sessionId: string | undefined) {
  if (login?.userId === userId && login?.sessionId === sessionId) return
  const previous = login
  login = userId && sessionId ? { userId, sessionId } : null
  if (previous) {
    keys.delete(previous.userId)
    closeChatHistoryStorage(previous.userId)
    void deleteSecureCryptoKey(loginKey(previous.userId, previous.sessionId)).catch(() => {})
  }
}

function activateHistoryVault(userId: string, key: CryptoKey) {
  keys.set(userId, key)
  openChatHistoryStorage(userId)
  restoreLegacySenChatHistory(userId)
  window.dispatchEvent(new Event('sen-chat-history-change'))
  window.dispatchEvent(new Event('senchat-sync-completed'))
}

export async function flushHistoryVault(userId: string) {
  const flush = flushers.get(userId)
  if (!flush) return
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    await Promise.race([flush(), new Promise<void>((resolve) => { timer = setTimeout(resolve, 2500) })])
  } finally { clearTimeout(timer) }
}
const toBase64 = (bytes: Uint8Array) => btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
const fromBase64 = (value: string) => Uint8Array.from(atob(value), (byte) => byte.charCodeAt(0))

async function seal(key: CryptoKey, userId: string, id: string, value: string): Promise<Envelope> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encrypted = await crypto.subtle.encrypt({
    name: 'AES-GCM', iv, additionalData: encoder.encode(userId + ':' + id),
  }, key, encoder.encode(value))
  return { event_id: id, iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(encrypted)) }
}

async function open(key: CryptoKey, userId: string, entry: Envelope) {
  return decoder.decode(await crypto.subtle.decrypt({
    name: 'AES-GCM', iv: fromBase64(entry.iv), additionalData: encoder.encode(userId + ':' + entry.event_id),
  }, key, fromBase64(entry.ciphertext)))
}

export async function getHistoryVaultKey(userId: string): Promise<CryptoKey | null> {
  const current = login
  if (current?.userId === userId && !keys.has(userId)) {
    current.restoration ??= (async () => {
      try {
        const key = await getSecureCryptoKey(loginKey(userId, current.sessionId))
        if (key && login === current && getSenChatAccount() === userId && !keys.has(userId)) {
          activateHistoryVault(userId, key)
        }
      } catch {}
    })()
    await current.restoration
  }
  return login === current ? keys.get(userId) || null : null
}

export async function unlockHistoryVault(userId: string, password: string, sessionId?: string) {
  const current = login
  if (sessionId && (current?.userId !== userId || current.sessionId !== sessionId)) {
    throw new Error('Phiên đăng nhập Sen Chat đã thay đổi.')
  }
  if (password.length < 12) throw new Error('Dùng mật khẩu khôi phục ít nhất 12 ký tự.')
  const context = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey({
    name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: encoder.encode(configValue + ':' + userId),
  }, context, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  const config = () => chatRequest<{ config: Envelope | null }>('history?config=1', undefined, 'GET', userId)
  let known = (await config()).config
  if (!known) {
    await chatRequest('history', { entries: [await seal(key, userId, 'config', configValue)] }, 'POST', userId)
    known = (await config()).config
  }
  try {
    if (!known || await open(key, userId, known) !== configValue) throw new Error()
  } catch { throw new Error('Mật khẩu khôi phục không đúng.') }
  if (getSenChatAccount() !== userId || login !== current) throw new Error('Phiên đăng nhập Sen Chat đã thay đổi.')
  activateHistoryVault(userId, key)
  if (current?.userId === userId) {
    const name = loginKey(userId, current.sessionId)
    await saveSecureCryptoKey(name, key).catch(() => {})
    if (login !== current) {
      await deleteSecureCryptoKey(name).catch(() => {})
      throw new Error('Phiên đăng nhập Sen Chat đã thay đổi.')
    }
  }
  void deleteSecureCryptoKey('sen-chat-history-key:' + userId).catch(() => {})
}

export function startHistoryVault(userId: string) {
  const currentLogin = login
  let stopped = false
  let pending = false
  let running = false
  let consecutiveFailures = 0
  let authHalted = false
  let vaultKeyMissing = false
  const cursorKey = senChatAccountKey('history-vault-cursor')
  const indexKey = senChatAccountKey('history-vault-index')
  if (!cursorKey || !indexKey) return () => {}
  let cursor = localStorage.getItem(cursorKey) || '0'
  let index: Record<string, true> = {}
  try { index = JSON.parse(localStorage.getItem(indexKey) || '{}') } catch {}
  const current = () => !stopped && login === currentLogin && getSenChatAccount() === userId
  const isVisible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden'
  const isChatPath = () => {
    if (typeof window === 'undefined' || !window.location?.pathname) return false
    const p = window.location.pathname
    return p === '/chat' || p === '/m/chat' || p.includes('/e2ee/')
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  let pollTimer: ReturnType<typeof setTimeout> | undefined
  let completion: Promise<void> | undefined

  function scheduleNextPoll() {
    clearTimeout(pollTimer)
    if (!current() || authHalted || vaultKeyMissing || !isVisible()) return
    const baseMs = isChatPath() ? 10_000 : 60_000
    const delayMs = consecutiveFailures > 0
      ? Math.min(300_000, 10_000 * (2 ** Math.min(consecutiveFailures - 1, 5)))
      : baseMs
    pollTimer = setTimeout(() => schedule(), delayMs)
  }

  async function sync() {
    if (!current()) return
    if (running) { pending = true; return }
    running = true
    let completed: () => void = () => {}
    completion = new Promise<void>((resolve) => { completed = resolve })
    try {
      const key = await getHistoryVaultKey(userId)
      if (!key || !current()) {
        if (!key) vaultKeyMissing = true
        return
      }
      vaultKeyMissing = false
      const groups = new Map<string, SenChatConversation>()
      let loadedGroups = false
      const changed = new Map<string, { conversation: SenChatConversation; messages: Map<string, SenChatMessage> }>()
      for (;;) {
        const { entries } = await chatRequest<{ entries: Array<Envelope & { seq: number }> }>(
          'history?after=' + cursor, undefined, 'GET', userId,
        )
        if (!current() || !entries.length) break
        for (const entry of entries) {
          const record = JSON.parse(await open(key, userId, entry)) as VaultRecord
          let { conversation } = record
          const { message } = record
          if (conversation?.id && message?.id && message.conversationId === conversation.id) {
            if (conversation.isGroup) {
              if (!loadedGroups) {
                const result = await chatRequest<{ conversations: SenChatConversation[] }>('mls/group', undefined, 'GET', userId)
                for (const group of result.conversations) groups.set(group.id, group)
                loadedGroups = true
              }
              const member = groups.get(conversation.id)
              if (!member) { cursor = String(entry.seq); continue }
              conversation = member
            }
            if (!changed.has(conversation.id)) changed.set(conversation.id, {
              conversation, messages: new Map(getLocalMessages(conversation.id).map((item) => [item.id, item])),
            })
            const messages = changed.get(conversation.id)!.messages
            if (!messages.has(message.id)) messages.set(message.id, message)
            index[conversation.id + ':' + message.id] = true
          }
          cursor = String(entry.seq)
        }
        if (entries.length < 24) break
      }
      if (!current()) return
      for (const [id, item] of changed) {
        if (!getLocalConversations().some((conversation) => conversation.id === id)) saveLocalConversation(item.conversation)
        // Include any messages written while the server request was in flight.
        for (const message of getLocalMessages(id)) item.messages.set(message.id, message)
        saveLocalMessages(id, [...item.messages.values()])
        window.dispatchEvent(new CustomEvent('sen-chat-update', { detail: id }))
      }
      if (changed.size) localStorage.setItem(indexKey!, JSON.stringify(index))
      localStorage.setItem(cursorKey!, cursor)
      const queue: Array<{ key: string; envelope: Envelope }> = []
      const flush = async () => {
        if (!queue.length || !current()) return
        await chatRequest('history', { entries: queue.map(({ envelope }) => envelope) }, 'POST', userId)
        for (const item of queue.splice(0)) index[item.key] = true
        localStorage.setItem(indexKey!, JSON.stringify(index))
      }
      for (const conversation of getLocalConversations()) {
        for (const message of getLocalMessages(conversation.id)) {
          if (!current()) return
          if (!['sent', 'received', 'seen'].includes(message.status)) continue
          const itemKey = conversation.id + ':' + message.id
          if (index[itemKey]) continue
          const record = JSON.stringify({ conversation: { ...conversation, unreadCount: 0, lastMessage: undefined }, message })
          if (encoder.encode(record).length > 55000) continue
          queue.push({ key: itemKey, envelope: await seal(key, userId, crypto.randomUUID(), record) })
          if (queue.length === 12) await flush()
        }
      }
      await flush()
      consecutiveFailures = 0
      authHalted = false
      if (current()) window.dispatchEvent(new CustomEvent('sen-chat-history-status', { detail: 'Đã đồng bộ lịch sử' }))
    } catch (error) {
      const status = typeof error === 'object' && error !== null && 'status' in error
        ? Number((error as { status?: number }).status)
        : undefined
      if (status === 401 || status === 403) {
        authHalted = true
      } else {
        consecutiveFailures = Math.min(consecutiveFailures + 1, 6)
      }
      if (current()) {
        cursor = localStorage.getItem(cursorKey!) || '0'
        window.dispatchEvent(new CustomEvent('sen-chat-history-status', { detail: error instanceof Error ? error.message : 'Chưa đồng bộ được lịch sử.' }))
      }
    } finally {
      running = false
      completed()
      if (pending && !authHalted) { pending = false; schedule() }
      else scheduleNextPoll()
    }
  }
  function schedule() {
    if (!current() || authHalted || !isVisible()) return
    clearTimeout(timer)
    timer = setTimeout(() => void sync(), 120)
  }
  const onHistoryChange = () => {
    authHalted = false
    vaultKeyMissing = false
    consecutiveFailures = 0
    schedule()
  }
  const onVisibilityOrOnline = () => {
    if (!current() || !isVisible() || authHalted || vaultKeyMissing) return
    schedule()
  }
  flushers.set(userId, async () => {
    authHalted = false
    vaultKeyMissing = false
    if (running) await completion
    await sync()
  })
  window.addEventListener('sen-chat-history-change', onHistoryChange)
  window.addEventListener('online', onVisibilityOrOnline)
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityOrOnline)
  }
  schedule()
  return () => {
    stopped = true
    clearTimeout(pollTimer)
    clearTimeout(timer)
    window.removeEventListener('sen-chat-history-change', onHistoryChange)
    window.removeEventListener('online', onVisibilityOrOnline)
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityOrOnline)
    }
    flushers.delete(userId)
  }
}
