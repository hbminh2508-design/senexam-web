import { chatDb, chatUuid } from '@/lib/senChatAlertsServer'
import { getUserFromRequest } from '@/lib/supabaseAdmin'

const table = 'chat_history_vault'
const fields = 'seq,event_id,ciphertext,iv'
const headers = { 'Cache-Control': 'no-store' }

export async function GET(request: Request) {
  const user = await getUserFromRequest(request)
  if (!user) return Response.json({ error: 'Cần đăng nhập.' }, { status: 401 })
  const params = new URL(request.url).searchParams
  const after = params.get('after') || '0'
  if (!/^\d{1,19}$/.test(after)) return Response.json({ error: 'Mốc đồng bộ không hợp lệ.' }, { status: 400 })
  const query = chatDb().from(table).select(fields).eq('user_id', user.id)
  if (params.has('config')) {
    const { data, error } = await query.eq('event_id', 'config').maybeSingle()
    if (error) return Response.json({ error: 'Kho lịch sử chưa sẵn sàng.' }, { status: 503 })
    return Response.json({ config: data }, { headers })
  }
  const { data, error } = await query.neq('event_id', 'config').gt('seq', after).order('seq').limit(24)
  if (error) return Response.json({ error: 'Không thể đọc lịch sử đồng bộ.' }, { status: 503 })
  return Response.json({ entries: data }, { headers })
}

export async function POST(request: Request) {
  const user = await getUserFromRequest(request)
  if (!user) return Response.json({ error: 'Cần đăng nhập.' }, { status: 401 })
  const text = await request.text()
  if (text.length > 920000) return Response.json({ error: 'Gói đồng bộ quá lớn.' }, { status: 413 })
  let entries
  try { entries = JSON.parse(text)?.entries } catch {}
  if (!Array.isArray(entries) || !entries.length || entries.length > 12 || entries.some((entry) =>
    !entry || typeof entry.event_id !== 'string' || !(entry.event_id === 'config' || chatUuid.test(entry.event_id)) ||
    typeof entry.iv !== 'string' || !/^[\w+/]{16}$/.test(entry.iv) ||
    typeof entry.ciphertext !== 'string' || entry.ciphertext.length < 24 || entry.ciphertext.length > 74000 ||
    !/^[A-Za-z0-9+/]+=*$/.test(entry.ciphertext),
  )) return Response.json({ error: 'Gói đồng bộ không hợp lệ.' }, { status: 400 })
  const { error } = await chatDb().from(table).upsert(entries.map(({ event_id, ciphertext, iv }) =>
    ({ user_id: user.id, event_id, ciphertext, iv })), { onConflict: 'user_id,event_id', ignoreDuplicates: true })
  if (error) return Response.json({ error: 'Không thể lưu lịch sử trên máy chủ.' }, { status: 503 })
  return Response.json({ ok: true }, { headers })
}
