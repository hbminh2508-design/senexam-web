import { senChatAccountKey } from './senChatAccount.mjs'

/**
 * Sen Chat Offline Queue & Idempotency Engine
 * Manages outgoing messages when network is lost and ensures exactly-once delivery
 * using cryptographic/deterministic idempotency keys upon reconnection.
 */

// In-memory fallback for pure Node.js environments and SSR
const inMemoryStore = new Map()

function getStorageItem(key) {
  if (typeof window !== 'undefined') {
    key = senChatAccountKey(key)
    if (!key) return null
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      return window.localStorage.getItem(key)
    } catch {
      return null
    }
  }
  return inMemoryStore.get(key) || null
}

function setStorageItem(key, value) {
  if (typeof window !== 'undefined') {
    key = senChatAccountKey(key)
    if (!key) return
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(key, value)
      return
    } catch {
      // QuotaExceeded or disabled
    }
  }
  inMemoryStore.set(key, value)
}

function removeStorageItem(key) {
  if (typeof window !== 'undefined') {
    key = senChatAccountKey(key)
    if (!key) return
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(key)
      return
    } catch {}
  }
  inMemoryStore.delete(key)
}

/**
 * Generates an idempotency key guaranteeing exactly-once submission.
 */
export function generateIdempotencyKey(senderId = 'user', conversationId = 'conv', timestamp = Date.now(), entropy = '') {
  const cleanSender = String(senderId).slice(-8).replace(/[^a-zA-Z0-9]/g, '') || 'usr'
  const cleanConv = String(conversationId).slice(-8).replace(/[^a-zA-Z0-9]/g, '') || 'cnv'
  const randomPart = entropy
    ? String(entropy).slice(0, 10).replace(/[^a-zA-Z0-9_-]/g, '_')
    : Math.random().toString(36).substring(2, 9)
  return `idem_${cleanSender}_${cleanConv}_${timestamp}_${randomPart}`
}

/**
 * Creates an offline queue manager instance.
 */
export function createOfflineQueue(options = {}) {
  const queueKey = options.queueKey || 'sen_chat_offline_queue'
  const processedKey = options.processedKey || 'sen_chat_processed_idempotency_keys'
  const maxRetries = options.maxRetries || 5

  function loadQueue() {
    try {
      const raw = getStorageItem(queueKey)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  }

  function saveQueue(list) {
    setStorageItem(queueKey, JSON.stringify(list))
  }

  function loadProcessedKeys() {
    try {
      const raw = getStorageItem(processedKey)
      return raw ? new Set(JSON.parse(raw)) : new Set()
    } catch {
      return new Set()
    }
  }

  function saveProcessedKeys(set) {
    // Giới hạn 1000 key gần nhất để tránh phình bộ nhớ
    const arr = Array.from(set).slice(-1000)
    setStorageItem(processedKey, JSON.stringify(arr))
  }

  return {
    /**
     * Enqueue a message for sending.
     * Prevents duplicate enqueuing if idempotencyKey is already processed or already in queue.
     */
    enqueue(message) {
      if (!message) throw new Error('Tin nhắn hàng đợi không hợp lệ')

      const timestamp = message.timestamp || Date.now()
      const idempotencyKey =
        message.idempotencyKey ||
        generateIdempotencyKey(message.senderId, message.conversationId, timestamp)

      const processed = loadProcessedKeys()
      if (processed.has(idempotencyKey)) {
        return {
          duplicate: true,
          status: 'already_processed',
          idempotencyKey,
          message: null,
        }
      }

      const queue = loadQueue()
      const existing = queue.find((item) => item.idempotencyKey === idempotencyKey)
      if (existing) {
        return {
          duplicate: true,
          status: existing.status,
          idempotencyKey,
          message: existing,
        }
      }

      const item = {
        ...message,
        idempotencyKey,
        timestamp,
        status: 'queued',
        retryCount: message.retryCount || 0,
        queuedAt: Date.now(),
      }

      queue.push(item)
      // Đảm bảo hàng đợi luôn xếp theo thứ tự thời gian tăng dần (FIFO)
      queue.sort((a, b) => a.timestamp - b.timestamp)
      saveQueue(queue)

      return {
        duplicate: false,
        status: 'queued',
        idempotencyKey,
        message: item,
      }
    },

    getQueue() {
      return loadQueue()
    },

    getPendingCount() {
      return loadQueue().filter((item) => item && item.status !== 'exhausted').length
    },

    dequeue(idempotencyKey) {
      const queue = loadQueue()
      const next = queue.filter((item) => item.idempotencyKey !== idempotencyKey)
      saveQueue(next)
    },

    markSending(idempotencyKey) {
      const queue = loadQueue()
      const item = queue.find((i) => i.idempotencyKey === idempotencyKey)
      if (item) {
        item.status = 'sending'
        item.lastAttemptAt = Date.now()
        saveQueue(queue)
      }
      return item
    },

    markSent(idempotencyKey) {
      const queue = loadQueue()
      const filtered = queue.filter((i) => i.idempotencyKey !== idempotencyKey)
      saveQueue(filtered)

      const processed = loadProcessedKeys()
      processed.add(idempotencyKey)
      saveProcessedKeys(processed)
    },

    markFailed(idempotencyKey, error = null) {
      const queue = loadQueue()
      const item = queue.find((i) => i.idempotencyKey === idempotencyKey)
      if (item) {
        item.retryCount = (item.retryCount || 0) + 1
        item.status = item.retryCount >= maxRetries ? 'exhausted' : 'failed'
        item.lastError = error ? String(error) : 'Lỗi gửi tin nhắn'
        item.lastAttemptAt = Date.now()
        saveQueue(queue)
      }
      return item
    },

    isProcessed(idempotencyKey) {
      return loadProcessedKeys().has(idempotencyKey)
    },

    clearQueue() {
      removeStorageItem(queueKey)
    },

    clearProcessed() {
      removeStorageItem(processedKey)
    },

    _isDraining: false,

    /**
     * Drains the queue in strict FIFO order using a provided async sendHandler.
     */
    async drainQueue(sendHandler) {
      if (typeof sendHandler !== 'function') {
        throw new Error('sendHandler must be an async function')
      }
      if (this._isDraining) {
        return { sent: 0, failed: 0, remaining: this.getPendingCount(), skipped: true }
      }
      this._isDraining = true
      try {
        const queue = loadQueue().filter((item) => item && item.status !== 'exhausted')
        let sentCount = 0
        let failedCount = 0

        for (const item of queue) {
          try {
            this.markSending(item.idempotencyKey)
            const result = await sendHandler(item)
            if (result && result.success !== false) {
              this.markSent(item.idempotencyKey)
              sentCount++
            } else {
              this.markFailed(item.idempotencyKey, result?.error || 'Send unsuccessful')
              failedCount++
            }
          } catch (err) {
            this.markFailed(item.idempotencyKey, err?.message || err)
            failedCount++
          }
        }

        const remaining = this.getPendingCount()
        return { sent: sentCount, failed: failedCount, remaining }
      } finally {
        this._isDraining = false
      }
    },

    /**
     * Deduplicates incoming/merged messages array using message ID and idempotency key.
     */
    deduplicateMessages(messages = []) {
      if (!Array.isArray(messages)) return []
      const seen = new Set()
      const result = []

      for (const msg of messages) {
        if (!msg) continue
        if ((msg.id && seen.has(msg.id)) || (msg.idempotencyKey && seen.has(msg.idempotencyKey))) {
          continue
        }
        if (msg.id) seen.add(msg.id)
        if (msg.idempotencyKey) seen.add(msg.idempotencyKey)
        result.push(msg)
      }

      return result
    },
  }
}
