import crypto from 'node:crypto'
import { NextResponse } from 'next/server'
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabaseAdmin'
import { chatAudience, chatUuid } from '@/lib/senChatAlertsServer'
import { supabase as publicSupabase } from '@/lib/supabaseClient'

export const dynamic = 'force-dynamic'

function getDb() {
  try {
    return getSupabaseAdmin()
  } catch (e) {
    return publicSupabase
  }
}

// In-Memory Fallback Store (Hàng đợi bộ nhớ tạm trong trường hợp bảng Supabase đang tạo hoặc migration)
interface MemoryQueueItem {
  id: string
  sender_id: string
  sender_name: string
  receiver_id: string
  device_id: string
  payload: any
  sync_type: string
  created_at: number
}

const memorySyncQueue: MemoryQueueItem[] = []

async function fetchUserConversationsFromDb(db: any, userId: string) {
  const { data: memberships, error } = await db
    .from('chat_members')
    .select(
      'role, joined_at, chat_conversations:conversation_id(id, type, title, avatar_url, mls_group_id, epoch, updated_at, created_at)'
    )
    .eq('user_id', userId)

  if (error) {
    throw new Error(error.message)
  }

  return (memberships || [])
    .map((m: any) => {
      const rawConv = m.chat_conversations || m.conversation
      const conv = Array.isArray(rawConv) ? rawConv[0] : rawConv
      if (!conv || !conv.id) return null
      const isGroup = conv.type === 'group'
      const updatedAtMs = conv.updated_at
        ? new Date(conv.updated_at).getTime()
        : conv.created_at
        ? new Date(conv.created_at).getTime()
        : Date.now()
      return {
        id: conv.id,
        type: conv.type || 'group',
        isGroup,
        partnerId: conv.mls_group_id || conv.id,
        partnerName: conv.title || (isGroup ? 'Nhóm chat' : 'Cuộc trò chuyện'),
        partnerIdentifier: isGroup ? 'Nhóm MLS' : '',
        mlsGroupId: conv.mls_group_id || null,
        mlsEpoch: conv.epoch ?? 0,
        epoch: conv.epoch ?? 0,
        role: m.role || 'member',
        avatarUrl: conv.avatar_url || '',
        partnerAvatar: conv.avatar_url || '',
        unreadCount: 0,
        updatedAt: isNaN(updatedAtMs) ? Date.now() : updatedAtMs,
        createdAt: conv.created_at || null,
      }
    })
    .filter(Boolean)
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action') || 'sync_conversations'

    if (action === 'sync_conversations') {
      const user = await getUserFromRequest(request)
      if (!user) {
        return NextResponse.json({ error: 'Chưa xác thực người dùng' }, { status: 401 })
      }
      const db = getDb()
      const conversations = await fetchUserConversationsFromDb(db, user.id)
      return NextResponse.json({ success: true, conversations })
    }

    return NextResponse.json({ error: 'Hành động không hợp lệ' }, { status: 400 })
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Lỗi máy chủ' }, { status: 500 })
  }
}

function sanitizeSyncSearchQuery(rawQuery: unknown): string {
  return String(rawQuery || '')
    .replace(/[,().%*_\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
}

async function authorizeDirectOrGroupTarget(db: any, senderId: string, rawTarget: string): Promise<string | null> {
  const target = rawTarget.trim().toLowerCase()
  if (!target || target === senderId.toLowerCase()) return target
  if (chatUuid.test(target)) {
    const groupAudience = await chatAudience(senderId, target).catch(() => [])
    if (groupAudience.length > 0) return target
    const directAudience = await chatAudience(senderId, '', target).catch(() => [])
    if (directAudience.length > 0) return target
    // Allow if caller is a member of an empty newly-created group they own
    const { data: selfMember } = await db
      .from('chat_members')
      .select('user_id')
      .eq('conversation_id', target)
      .eq('user_id', senderId)
      .maybeSingle()
    if (selfMember) return target
    return null
  }
  return null
}

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: 'Chưa xác thực người dùng' }, { status: 401 })
    }

    const body = await request.json().catch(() => null)
    if (!body) {
      return NextResponse.json({ error: 'Dữ liệu không hợp lệ' }, { status: 400 })
    }

    const { action = 'pull', receiverId, deviceId, message, query, payload, syncCode } = body
    const db = getDb()
    const userIdLower = user.id.toLowerCase()
    const userEmailLower = (user.email || '').trim().toLowerCase()

    // 1. TÌM KIẾM BẠN BÈ / ĐỐI TÁC TRÒ CHUYỆN (chỉ trả về thông tin công khai tối thiểu, không lộ SĐT người lạ)
    if (action === 'search_user') {
      const q = sanitizeSyncSearchQuery(query)
      if (!q || q.length < 2) {
        return NextResponse.json({ users: [] })
      }

      try {
        const isExactEmail = q.includes('@') && q.includes('.')
        const builder = db
          .from('profiles')
          .select('id, full_name, email, avatar_url, school, class_name')
          .neq('id', user.id)
          .limit(10)

        const { data: users, error } = isExactEmail
          ? await builder.eq('email', q.toLowerCase())
          : await builder.or(`email.ilike.%${q}%,full_name.ilike.%${q}%`)

        if (!error && users) {
          const formatted = users.map((u: any) => ({
            id: u.id,
            name: u.full_name || 'Người dùng',
            email: u.email || '',
            identifier: u.email || u.id,
            avatar: u.avatar_url || '',
            school: u.school || '',
            className: u.class_name || '',
          }))
          return NextResponse.json({ users: formatted })
        }
      } catch (searchErr) {
        console.warn('Lỗi tìm kiếm user qua profiles:', searchErr)
      }

      return NextResponse.json({ users: [] })
    }

    // 2. GỬI TIN NHẮN VÀO HÀNG ĐỢI ĐỒNG BỘ TẠM THỜI (Send to Transit Queue)
    if (action === 'send') {
      if (!receiverId || !message) {
        return NextResponse.json({ error: 'Thiếu receiverId hoặc message' }, { status: 400 })
      }

      const normReceiver = await authorizeDirectOrGroupTarget(db, user.id, String(receiverId))
      if (!normReceiver) {
        return NextResponse.json({ error: 'Bạn không có quyền gửi tới đích này.' }, { status: 403 })
      }

      const senderName = String(user.user_metadata?.full_name || user.email || 'Thành viên')
      const syncItem = {
        sender_id: user.id,
        sender_name: senderName,
        receiver_id: normReceiver,
        device_id: String(deviceId || 'dev_unknown'),
        payload: message,
        sync_type: 'message',
        created_at: new Date().toISOString(),
      }

      let insertedInDb = false
      try {
        const { error } = await db.from('chat_transit_queue').insert(syncItem)
        if (!error) {
          insertedInDb = true
        }
      } catch {
        // Fallback sang memory store
      }

      if (!insertedInDb) {
        memorySyncQueue.push({
          id: message.id || 'mem_' + Date.now() + '_' + Math.random(),
          sender_id: syncItem.sender_id,
          sender_name: syncItem.sender_name,
          receiver_id: syncItem.receiver_id,
          device_id: syncItem.device_id,
          payload: syncItem.payload,
          sync_type: syncItem.sync_type,
          created_at: Date.now(),
        })

        // Giữ in-memory queue dưới 1000 items để tiết kiệm RAM
        if (memorySyncQueue.length > 1000) {
          memorySyncQueue.splice(0, 200)
        }
      }

      return NextResponse.json({
        success: true,
        messageId: message.id,
        storedIn: insertedInDb ? 'database_queue' : 'memory_queue',
      })
    }

    // 3. THIẾT BỊ KÉO TIN NHẮN CỦA CHÍNH MÌNH VỀ MÁY & XOÁ NGAY TỨC THÌ TRÊN MÁY CHỦ
    if (action === 'pull') {
      const requestedReceiver = receiverId ? String(receiverId).trim().toLowerCase() : userIdLower
      const isOwnReceiver =
        requestedReceiver === userIdLower ||
        (Boolean(userEmailLower) && requestedReceiver === userEmailLower)
      if (!isOwnReceiver) {
        return NextResponse.json({ error: 'Bạn chỉ có thể kéo hàng đợi của chính mình.' }, { status: 403 })
      }

      const normReceiver = requestedReceiver
      const pulledMessages: any[] = []

      // 3.1 Kéo từ Supabase Database Table & Xóa Ngay Lập Tức
      try {
        const { data: rows, error } = await db
          .from('chat_transit_queue')
          .select('id, sender_id, sender_name, payload, sync_type, created_at')
          .eq('receiver_id', normReceiver)
          .order('created_at', { ascending: true })

        if (!error && rows && rows.length > 0) {
          const idsToDelete = rows.map((r: any) => r.id)

          // 🚨 BƯỚC QUYẾT ĐỊNH: XÓA NGAY LẬP TỨC TRÊN SERVER ĐỂ KHÔNG BỊ ĐẦY DUNG LƯỢNG
          await db.from('chat_transit_queue').delete().in('id', idsToDelete)

          rows.forEach((r: any) => {
            pulledMessages.push({
              ...(r.payload || {}),
              id: r.payload?.id || r.id,
              senderId: r.sender_id,
              senderName: r.sender_name,
              syncType: r.sync_type,
              serverTimestamp: r.created_at,
            })
          })
        }
      } catch {
        // Fallback sang memory
      }

      // 3.2 Kéo từ In-Memory Store & Xóa Ngay
      for (let i = memorySyncQueue.length - 1; i >= 0; i--) {
        const item = memorySyncQueue[i]
        if (item.receiver_id === normReceiver) {
          pulledMessages.push({
            ...(item.payload || {}),
            id: item.payload?.id || item.id,
            senderId: item.sender_id,
            senderName: item.sender_name,
            syncType: item.sync_type,
            serverTimestamp: new Date(item.created_at).toISOString(),
          })
          memorySyncQueue.splice(i, 1) // Xóa ngay khỏi memory
        }
      }

      return NextResponse.json({
        success: true,
        count: pulledMessages.length,
        messages: pulledMessages,
        serverCleared: true, // Xác nhận server đã xóa sạch
      })
    }

    // 4. ĐỒNG BỘ TOÀN BỘ DỮ LIỆU TỪ THIẾT BỊ NÀY SANG THIẾT BỊ KHÁC (luôn ràng buộc theo user.id)
    if (action === 'push_backup') {
      if (!payload) {
        return NextResponse.json({ error: 'Thiếu dữ liệu sao lưu' }, { status: 400 })
      }

      const rawCode = typeof syncCode === 'string' && /^[A-Za-z0-9_-]{4,32}$/.test(syncCode)
        ? syncCode
        : String(crypto.randomInt(100000, 1000000))
      const syncKey = `backup_${user.id}_${rawCode}`.toLowerCase()

      try {
        await db.from('chat_transit_queue').insert({
          sender_id: user.id,
          sender_name: String(user.user_metadata?.full_name || 'Thiết bị nguồn'),
          receiver_id: syncKey,
          device_id: String(deviceId || 'dev_source'),
          payload: payload,
          sync_type: 'history_bundle',
          created_at: new Date().toISOString(),
        })
      } catch {
        memorySyncQueue.push({
          id: 'bundle_' + rawCode,
          sender_id: user.id,
          sender_name: String(user.user_metadata?.full_name || 'Thiết bị nguồn'),
          receiver_id: syncKey,
          device_id: String(deviceId || 'dev_source'),
          payload: payload,
          sync_type: 'history_bundle',
          created_at: Date.now(),
        })
      }

      return NextResponse.json({
        success: true,
        syncCode: rawCode,
        message: 'Gói dữ liệu đã sẵn sàng trên hàng đợi tạm. Hãy nhập mã này trên thiết bị mới.',
      })
    }

    if (action === 'pull_backup') {
      if (!syncCode || typeof syncCode !== 'string' || !/^[A-Za-z0-9_-]{4,32}$/.test(syncCode)) {
        return NextResponse.json({ error: 'Thiếu hoặc sai định dạng syncCode' }, { status: 400 })
      }

      const syncKey = `backup_${user.id}_${syncCode}`.toLowerCase()
      let backupPayload: any = null

      try {
        const { data: rows } = await db
          .from('chat_transit_queue')
          .select('id, payload')
          .eq('receiver_id', syncKey)
          .limit(1)

        if (rows && rows.length > 0) {
          backupPayload = rows[0].payload
          // 🚨 XÓA NGAY LẬP TỨC GÓI SAO LƯU TRÊN SERVER
          await db.from('chat_transit_queue').delete().eq('id', rows[0].id)
        }
      } catch {}

      if (!backupPayload) {
        const memIdx = memorySyncQueue.findIndex((item) => item.receiver_id === syncKey)
        if (memIdx >= 0) {
          backupPayload = memorySyncQueue[memIdx].payload
          memorySyncQueue.splice(memIdx, 1) // Xóa ngay
        }
      }

      if (!backupPayload) {
        return NextResponse.json({ error: 'Mã đồng bộ không chính xác hoặc đã hết hạn.' }, { status: 404 })
      }

      return NextResponse.json({
        success: true,
        payload: backupPayload,
        message: 'Đồng bộ hoàn tất! Gói dữ liệu trên máy chủ đã được dọn sạch hoàn toàn.',
      })
    }

    // 5. TRUNG CHUYỂN TỆP (File Transit Relay) & PHÂN CHIA LUỒNG (Stream Dispatching)
    if (action === 'relay_stream') {
      const { streamTicket, fileMetadata, relayNodeId, targetDeviceId } = body
      const ticket = streamTicket || `stream_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`
      const relayItem = {
        sender_id: user.id,
        sender_name: String(user.user_metadata?.full_name || 'Thiết bị trung gian'),
        receiver_id: userIdLower,
        device_id: String(deviceId || relayNodeId || 'dev_relay'),
        payload: { streamTicket: ticket, fileMetadata, relayNodeId, targetDeviceId, timestamp: Date.now() },
        sync_type: 'relay_stream',
        created_at: new Date().toISOString(),
      }

      let storedInDb = false
      try {
        const { error } = await db.from('chat_transit_queue').insert(relayItem)
        if (!error) storedInDb = true
      } catch {}

      if (!storedInDb) {
        memorySyncQueue.push({
          id: ticket,
          ...relayItem,
          created_at: Date.now(),
        })
      }

      return NextResponse.json({
        success: true,
        streamTicket: ticket,
        dispatched: true,
        storedIn: storedInDb ? 'database_queue' : 'memory_queue',
        message: 'Đã thiết lập kênh phân chia luồng trung chuyển tệp thành công',
      })
    }

    // 6. ĐỒNG BỘ TIN NHẮN CHUẨN XÁC (Message Reconciliation Sync via Server)
    if (action === 'sync_messages') {
      const { conversationId, messages: newMessages, lastSyncTime } = body
      const syncedCount = Array.isArray(newMessages) ? newMessages.length : 0

      if (syncedCount > 0) {
        const syncItem = {
          sender_id: user.id,
          sender_name: String(user.user_metadata?.full_name || 'Device Node'),
          receiver_id: userIdLower,
          device_id: String(deviceId || 'dev_node'),
          payload: { conversationId, messages: newMessages, lastSyncTime },
          sync_type: 'message_sync',
          created_at: new Date().toISOString(),
        }
        try {
          await db.from('chat_transit_queue').insert(syncItem)
        } catch {
          memorySyncQueue.push({
            id: 'sync_' + Date.now(),
            ...syncItem,
            created_at: Date.now(),
          })
        }
      }

      return NextResponse.json({
        success: true,
        syncedCount,
        serverTimestamp: new Date().toISOString(),
        message: 'Đã đồng bộ phân chia luồng tin nhắn chuẩn xác về máy chủ trung gian',
      })
    }

    // 6.5 ĐỒNG BỘ DANH SÁCH NHÓM & HỘI THOẠI TỪ SUPABASE (sync_conversations)
    if (action === 'sync_conversations') {
      const conversations = await fetchUserConversationsFromDb(db, user.id)
      return NextResponse.json({
        success: true,
        conversations,
      })
    }

    return NextResponse.json({ error: 'Hành động không hợp lệ' }, { status: 400 })
  } catch (error: any) {
    console.error('Lỗi Sen Chat Sync Queue Route:', error)
    return NextResponse.json({ error: error?.message || 'Lỗi máy chủ' }, { status: 500 })
  }
}
