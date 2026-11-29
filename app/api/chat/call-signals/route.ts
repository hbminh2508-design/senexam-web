import { chatDb, chatUuid } from '@/lib/senChatAlertsServer'
import { getUserFromRequest } from '@/lib/supabaseAdmin'

async function authorize(request: Request) {
  const user = await getUserFromRequest(request)
  const url = new URL(request.url)
  const id = url.searchParams.get('callId')
  if (!user || !id || !chatUuid.test(id)) return null
  const db = chatDb()
  const { data } = await db.from('chat_call_invitations').select('state,expires_at')
    .eq('call_id', id).is('conversation_id', null)
    .or(`caller_id.eq.${user.id},recipient_id.eq.${user.id}`)
    .gte('created_at', new Date(Date.now() - 86400000).toISOString()).maybeSingle()
  return data && (data.state === 'accepted' || (data.state === 'ringing' && Date.parse(data.expires_at) > Date.now()))
    ? { db, id, userId: user.id, cursor: url.searchParams.get('after') || '0' } : null
}

export async function GET(request: Request) {
  const access = await authorize(request)
  if (!access) return Response.json({ error: 'Cuộc gọi không còn khả dụng.' }, { status: 403 })
  if (!/^\d{1,19}$/.test(access.cursor)) return Response.json({ error: 'Mốc tín hiệu không hợp lệ.' }, { status: 400 })
  const { data, error } = await access.db.from('chat_direct_signals').select('seq,signal_id,signal')
    .eq('call_id', access.id).neq('sender_id', access.userId).gt('seq', access.cursor).order('seq').limit(60)
  return error ? Response.json({ error: 'Không đọc được tín hiệu.' }, { status: 503 })
    : Response.json({ signals: data }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request) {
  const access = await authorize(request)
  if (!access) return Response.json({ error: 'Cuộc gọi không còn khả dụng.' }, { status: 403 })
  const text = await request.text()
  if (text.length > 32000) return Response.json({ error: 'Tín hiệu quá lớn.' }, { status: 413 })
  let body
  try { body = JSON.parse(text) } catch {}
  const signal = body?.signal
  if (typeof body?.signalId !== 'string' || !chatUuid.test(body.signalId) ||
    !(signal?.type === 'candidate' ? typeof signal.candidate?.candidate === 'string' :
      ['offer', 'answer'].includes(signal?.type) && signal.sdp?.type === signal.type && typeof signal.sdp?.sdp === 'string')) {
    return Response.json({ error: 'Tín hiệu không hợp lệ.' }, { status: 400 })
  }
  const { count } = await access.db.from('chat_direct_signals').select('seq', { count: 'exact', head: true })
    .eq('call_id', access.id).eq('sender_id', access.userId)
  if ((count ?? 0) >= 320) return Response.json({ error: 'Quá nhiều tín hiệu.' }, { status: 429 })
  const { error } = await access.db.from('chat_direct_signals').upsert({
    call_id: access.id, sender_id: access.userId, signal_id: body.signalId, signal,
  }, { onConflict: 'call_id,sender_id,signal_id', ignoreDuplicates: true })
  return error ? Response.json({ error: 'Không lưu được tín hiệu.' }, { status: 503 }) : Response.json({ ok: true })
}
