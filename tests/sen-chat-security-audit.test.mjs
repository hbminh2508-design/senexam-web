import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { createOfflineQueue } from '../lib/senChatOfflineQueue.mjs'
import { reconcileMessages } from '../lib/senChatDeviceRelay.mjs'
import {
  normalizeChatPlanTier,
  validateChatFileSize,
  validateGroupStorageQuota,
} from '../lib/chatLimits.mjs'

const readRepo = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8')

test('POST /api/chat/sync enforces authentication, binds senderId, sanitizes search, and restricts pull/backup ownership', () => {
  const src = readRepo('app/api/chat/sync/route.ts')
  assert.match(src, /export async function POST[\s\S]*?const user = await getUserFromRequest\(request\)/)
  assert.ok(src.includes('sanitizeSyncSearchQuery'))
  assert.ok(!src.includes("sender_id: String(senderId || 'anon')"))
  assert.ok(src.includes('authorizeDirectOrGroupTarget'))
  assert.ok(src.includes('isOwnReceiver'))
  assert.ok(src.includes('backup_${user.id}_'))
  assert.ok(!src.includes('phone_number.ilike'))

  const relayTs = readRepo('lib/senChatDeviceRelay.ts')
  assert.ok(relayTs.includes('headers.Authorization = `Bearer ${token}`'))
})

test('GET /api/chat/attachments/stream blocks expired files and never auto-inserts strangers into chat_members', () => {
  const src = readRepo('app/api/chat/attachments/stream/route.ts')
  assert.ok(src.includes('attachment.expires_at') && src.includes('is_pinned_permanent'))
  assert.ok(!src.includes("from('chat_members').insert"), 'stream route must never insert callers into chat_members')
  assert.ok(src.includes('chat_friendships'))
  assert.ok(src.includes("if (!conv || conv.type === 'group')"))
})

test('POST /api/chat/attachments/upload shares membership authorization and validates direct storagePath', () => {
  const src = readRepo('app/api/chat/attachments/upload/route.ts')
  assert.ok(src.includes('verifyConversationUploadAccess'))
  assert.ok(src.includes('isValidDirectStoragePath'))
  assert.ok(src.includes("storagePath.startsWith(`${conversationId}/`)"))
  assert.ok(src.includes("storagePath.includes('..')"))
})

test('POST /api/chat/attachments/purge-expired enforces admin or timing-safe cron secret auth', () => {
  const src = readRepo('app/api/chat/attachments/purge-expired/route.ts')
  assert.ok(src.includes('getUserFromRequest(request)'))
  assert.ok(src.includes('timingSafeEqual'))
  assert.ok(src.includes("profile?.role !== 'admin'"))
})

test('POST /api/chat/mls/members verifies owner/admin role before reading member count or plan quota', () => {
  const src = readRepo('app/api/chat/mls/members/route.ts')
  const postSlice = src.slice(src.indexOf('export async function POST'))
  const authIdx = postSlice.indexOf('callerMembership')
  const planIdx = postSlice.indexOf('validateGroupMemberLimit')
  assert.ok(authIdx > 0 && planIdx > 0 && authIdx < planIdx)
  assert.ok(postSlice.includes("callerMembership.role !== 'owner' && callerMembership.role !== 'admin'"))
})

test('Offline queue deduplicates mixed id/idempotencyKey entries, skips exhausted items, and locks concurrent drains', async () => {
  const queue = createOfflineQueue({ userId: 'audit-user-' + Date.now() })
  queue.clearQueue()
  queue.clearProcessed()

  const deduped = queue.deduplicateMessages([
    { id: 'm1', content: 'first' },
    { id: 'm1', idempotencyKey: 'k1', content: 'duplicate' },
    { id: 'm2', idempotencyKey: 'k2', content: 'second' },
    { id: 'm2-alt', idempotencyKey: 'k2', content: 'duplicate-by-key' },
  ])
  assert.equal(deduped.length, 2)
  assert.deepEqual(deduped.map((m) => m.id), ['m1', 'm2'])

  const active = queue.enqueue({ conversationId: 'c1', senderId: 'u1', receiverId: 'u2', content: 'ok', idempotencyKey: 'active-1' })
  const exhausted = queue.enqueue({ conversationId: 'c1', senderId: 'u1', receiverId: 'u2', content: 'dead', idempotencyKey: 'dead-1' })
  assert.ok(active && exhausted)
  for (let i = 0; i < 5; i++) queue.markFailed('dead-1', 'err')

  assert.equal(queue.getPendingCount(), 1)
  let calls = 0
  const [res1, res2] = await Promise.all([
    queue.drainQueue(async () => {
      calls++
      await new Promise((r) => setTimeout(r, 25))
      return { success: true }
    }),
    queue.drainQueue(async () => {
      calls++
      return { success: true }
    }),
  ])
  assert.equal(calls, 1)
  assert.equal(res1.sent, 1)
  assert.equal(res2.skipped, true)
  queue.clearQueue()
  queue.clearProcessed()
})

test('reconcileMessages prioritizes recall tombstones and preserves failed/waiting_for_device states', () => {
  const recalledLocalVsStaleRemote = reconcileMessages(
    [{ id: 'm1', content: 'Tin nhắn đã được thu hồi', isDeleted: true, type: 'system', status: 'sent', createdAt: '2026-01-01T00:00:00Z' }],
    [{ id: 'm1', content: 'plaintext leak', isDeleted: false, type: 'text', status: 'seen', createdAt: '2026-01-01T00:00:00Z' }]
  )
  assert.equal(recalledLocalVsStaleRemote[0].isDeleted, true)
  assert.equal(recalledLocalVsStaleRemote[0].content, 'Tin nhắn đã được thu hồi')

  const liveLocalVsRecalledRemote = reconcileMessages(
    [{ id: 'm2', content: 'still visible', isDeleted: false, type: 'text', status: 'seen', createdAt: '2026-01-01T00:00:00Z' }],
    [{ id: 'm2', content: 'Tin nhắn đã được thu hồi', isDeleted: true, type: 'system', status: 'sent', createdAt: '2026-01-01T00:00:00Z' }]
  )
  assert.equal(liveLocalVsRecalledRemote[0].isDeleted, true)

  const statusPreserved = reconcileMessages(
    [
      { id: 'm3', status: 'waiting_for_device', createdAt: '2026-01-01T00:00:00Z' },
      { id: 'm4', status: 'failed', createdAt: '2026-01-01T00:00:01Z' },
    ],
    [
      { id: 'm3', status: 'sent', createdAt: '2026-01-01T00:00:00Z' },
      { id: 'm4', status: 'sending', createdAt: '2026-01-01T00:00:01Z' },
    ]
  )
  assert.equal(statusPreserved[0].status, 'sent')
  assert.equal(statusPreserved[1].status, 'failed')
})

test('chatLimits normalizes tier aliases and rejects non-positive or non-finite file sizes', () => {
  assert.equal(normalizeChatPlanTier('premium+'), 'premium_plus')
  assert.equal(normalizeChatPlanTier('one_lite'), 'sen_one_lite')
  assert.equal(normalizeChatPlanTier('one'), 'sen_one')
  assert.equal(normalizeChatPlanTier('vip'), 'vip')
  const liteOver = validateChatFileSize(200 * 1024 * 1024, 'lite')
  assert.equal(liteOver.allowed, false)
  assert.ok(liteOver.error?.includes('Sen Lite'))
  assert.equal(validateChatFileSize(0, 'free').allowed, false)
  assert.equal(validateChatFileSize(-5, 'pro').allowed, false)
  assert.equal(validateChatFileSize(Number.NaN, 'pro').allowed, false)
  assert.equal(validateGroupStorageQuota(0, 0).allowed, false)
  assert.equal(validateGroupStorageQuota(0, -10).allowed, false)
})

test('Chat backend routes enforce validation, fail-closed checks, and state consistency', () => {
  const devMgmt = readRepo('app/api/chat/device-management/route.ts')
  assert.ok(devMgmt.includes(".eq('is_active', true)"))
  assert.match(devMgmt, /from\('chat_inbox_devices'\)\s*\.delete\(\)/)

  const friendInv = readRepo('app/api/chat/friend-invitation/route.ts')
  assert.ok(friendInv.includes(".eq('status', 'pending')"))
  assert.match(friendInv, /\.delete\(\)\s*\.eq\('user_id', targetUserId\)\s*\.eq\('friend_id', user\.id\)/)

  const calls = readRepo('app/api/chat/calls/route.ts')
  assert.ok(calls.indexOf("from('chat_call_sessions')") < calls.indexOf("from('chat_call_participants')"))

  const callAlerts = readRepo('app/api/chat/call-alerts/route.ts')
  assert.ok(callAlerts.includes('{ status: 409 }'))

  const recall = readRepo('app/api/chat/messages/recall/route.ts')
  assert.ok(recall.includes('if (!data?.success)'))
  assert.ok(recall.includes("from('chat_attachments')"))

  const purge = readRepo('app/api/chat/account/purge/route.ts')
  assert.ok(purge.includes('if (!result?.success)'))

  const cleanup = readRepo('lib/senChatAccountCleanup.mjs')
  assert.ok(cleanup.includes("from('sen-chat-attachments').remove"))
  assert.ok(cleanup.includes("c.type !== 'group'"))

  const commits = readRepo('app/api/chat/mls/commits/route.ts')
  assert.ok(commits.includes('Number.isSafeInteger(sinceEpoch)'))

  const inbox = readRepo('app/api/chat/inbox/route.ts')
  assert.ok(inbox.includes('Array.isArray(entry)'))

  const notifications = readRepo('app/api/chat/notifications/route.ts')
  assert.ok(notifications.includes('{ status: 503 }'))

  const extendRetention = readRepo('app/api/chat/attachments/extend-retention/route.ts')
  assert.ok(extendRetention.includes("['owner', 'admin'].includes(member.role)"))

  const mlsGroup = readRepo('app/api/chat/mls/group/route.ts')
  assert.ok(mlsGroup.includes('body.avatarUrl !== undefined'))

  const kp = readRepo('app/api/chat/mls/key-package/route.ts')
  assert.ok(kp.includes("from('chat_friendships')"))

  const senai = readRepo('app/api/chat/senai/route.ts')
  assert.ok(senai.includes('{ status: 503 }'))

  const stt = readRepo('app/api/chat/stt/route.ts')
  assert.ok(stt.includes('MAX_INLINE_AUDIO_BYTES'))
  assert.ok(stt.includes("normalizedMime.startsWith('audio/')"))
})

test('Chat client, media, MLS, and UI fixes maintain regression contracts', () => {
  const inboxClient = readRepo('lib/senChatInbox.ts')
  assert.ok(inboxClient.includes('for (let page = 0; page < 20; page++)'))
  assert.ok(inboxClient.includes('getLocalMessages(conversation.id).find'))

  const storageClient = readRepo('lib/senChatStorage.ts')
  assert.ok(storageClient.includes('conv.updatedAt ??'))
  assert.ok(storageClient.includes('accountPrefix'))

  const typingHook = readRepo('lib/useSenChatTyping.ts')
  assert.ok(typingHook.includes('prevPathRef'))
  assert.ok(typingHook.includes('navigator.onLine'))

  const quickMessages = readRepo('app/components/SenChatQuickMessages.tsx')
  assert.ok(quickMessages.includes('isSessionLocked()'))
  assert.ok(quickMessages.includes("message.type === 'like' ? '👍'"))

  const sttLib = readRepo('lib/senChatVoiceSTT.ts')
  assert.ok(sttLib.includes('!Number.isFinite(seconds)'))

  const mlsModal = readRepo('components/chat/ChatMlsGroupModal.tsx')
  assert.ok(!mlsModal.includes('generateMlsKeyPackage(targetEmail)'))

  const convLink = readRepo('lib/senChatConversationLink.ts')
  assert.ok(convLink.includes("'/m/chat'"))

  const mobileChat = readRepo('app/m/chat/page.tsx')
  assert.ok(mobileChat.includes('onStartChatWithUser={openFriendConversation}'))
  assert.ok(!mobileChat.includes('onSelectFriend={openFriendConversation}'))
  assert.ok(mobileChat.includes('!res.ok && res.status !== 404'))
  assert.ok(mobileChat.includes('setInputText(nextText)'))
})
