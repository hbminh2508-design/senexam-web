import { chatAudience, chatDb, chatUuid } from '@/lib/senChatAlertsServer'
import { getUserFromRequest } from '@/lib/supabaseAdmin'

async function authorize(request: Request) {
  const user = await getUserFromRequest(request)
  const params = new URL(request.url).searchParams
  const room = params.get('room')
  const group = params.get('group') === '1'
  if (!user || !room || !chatUuid.test(room)) return null
  const audience = await chatAudience(user.id, group ? room : '', group ? undefined : room)
  return audience.length ? { user, room, group, audience, db: chatDb() } : null
}

export async function GET(request: Request) {
  const access = await authorize(request)
  if (!access) return Response.json({ count: 0 }, { status: 403 })
  const { count, error } = await access.db.from('chat_typing_status').select('user_id', { count: 'exact', head: true })
    .eq('room_id', access.group ? access.room : access.user.id).eq('is_group', access.group)
    .in('user_id', access.audience).gt('expires_at', new Date().toISOString())
  return Response.json({ count: count || 0 }, { status: error ? 503 : 200, headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request) {
  const access = await authorize(request)
  if (!access) return Response.json({ error: 'Hội thoại không khả dụng.' }, { status: 403 })
  const { typing } = await request.json().catch(() => ({}))
  if (typeof typing !== 'boolean') return Response.json({ error: 'Trạng thái không hợp lệ.' }, { status: 400 })
  const { error } = typing
    ? await access.db.from('chat_typing_status').upsert({
      room_id: access.room, user_id: access.user.id, is_group: access.group,
      expires_at: new Date(Date.now() + 5500).toISOString(),
    })
    : await access.db.from('chat_typing_status').delete()
      .eq('room_id', access.room).eq('user_id', access.user.id).eq('is_group', access.group)
  return Response.json({ ok: !error }, { status: error ? 503 : 200 })
}
