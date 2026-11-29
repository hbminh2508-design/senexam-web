import { createCipheriv, createDecipheriv, createHmac, pbkdf2, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { createClient } from '@supabase/supabase-js'
import { chatDb } from '@/lib/senChatAlertsServer'
import { getUserFromRequest } from '@/lib/supabaseAdmin'

const headers = { 'Cache-Control': 'no-store' }
const fail = (error: string, status: number) => Response.json({ error }, { status, headers })
const table = 'chat_history_pin'
const deriveLegacyKey = promisify(pbkdf2)
type PinRecord = { hash: string; date: string }

export async function GET(request: Request) {
  const user = await getUserFromRequest(request)
  if (!user) return fail('Cần đăng nhập.', 401)
  const db = chatDb()
  const { data, error } = await db.from(table).select('revision').eq('user_id', user.id).maybeSingle()
  if (error) return fail('Chưa thể tải thiết lập PIN.', 503)
  if (data) return Response.json({ enabled: true, configured: true, legacy: false }, { headers })
  const existing = await db.from('chat_history_vault').select('event_id').eq('user_id', user.id).eq('event_id', 'config').maybeSingle()
  if (existing.error) return fail('Chưa thể tải thiết lập PIN.', 503)
  return Response.json({ enabled: true, configured: false, legacy: Boolean(existing.data) }, { headers })
}

export async function POST(request: Request) {
  const user = await getUserFromRequest(request)
  if (!user) return fail('Cần đăng nhập.', 401)
  const body = await request.json().catch(() => null)
  const { action, pin, confirm, password, legacy } = body || {}
  if (!['setup', 'unlock', 'reset'].includes(action) || typeof pin !== 'string' || !/^\d{6}$/.test(pin) ||
    (action !== 'unlock' && pin !== confirm)) return fail('Nhập đúng mã PIN 6 chữ số và xác nhận lại.', 400)

  const db = chatDb()
  const { data: row, error } = await db.from(table).select('*').eq('user_id', user.id).maybeSingle()
  if (error) return fail('Chưa thể đọc thiết lập PIN.', 503)
  const environmentKey = process.env.SEN_CHAT_PIN_SECRET
  const validKey = (key: unknown): key is string => typeof key === 'string' && /^[a-f0-9]{64}$/i.test(key)
  const keySource = row?.key_source ?? (validKey(environmentKey) ? 'environment' : 'managed')
  const managed = keySource === 'managed'
    ? await db.from('sen_chat_managed_pin_key').select('secret').eq('singleton', true).single()
    : null
  const root = managed ? managed.data?.secret : environmentKey
  if (!validKey(root)) return fail('Chưa thể lấy khóa bảo vệ PIN. Bạn có thể thử lại hoặc tiếp tục mà không lưu.', 503)
  const digest = (value: string) => createHmac('sha256', Buffer.from(root, 'hex')).update(value).digest()
  const hash = digest('pin:' + user.id + ':' + pin)
  const key = digest('vault:' + user.id)
  const history: PinRecord[] = row?.history || []
  const matches = (record: PinRecord) => timingSafeEqual(Buffer.from(record.hash, 'hex'), hash)
  const now = new Date()
  const revision = randomUUID()
  const update = (values: object) => db.from(table).update({ ...values, revision }).eq('user_id', user.id)
    .eq('revision', row.revision).select('revision').maybeSingle()
  const reply = (secret: string) => Response.json({ secret }, { headers })
  const unwrap = () => {
    const [iv, tag, data] = (row.wrapped_secret as string).split('.').map((part) => Buffer.from(part, 'base64url'))
    const cipher = createDecipheriv('aes-256-gcm', key, iv)
    cipher.setAuthTag(tag)
    return Buffer.concat([cipher.update(data), cipher.final()]).toString('utf8')
  }

  try {
    if (action === 'unlock') {
      if (!row) return fail('Bạn chưa tạo mã PIN.', 409)
      if (row.blocked_until && Date.parse(row.blocked_until) > now.getTime()) return fail('Bạn đã thử quá nhiều lần. Hãy thử lại sau 15 phút.', 429)
      const correct = history[0] && matches(history[0])
      const attempts = correct ? 0 : (row.blocked_until ? 1 : row.attempts + 1)
      const changed = await update({ attempts, blocked_until: attempts >= 5 ? new Date(now.getTime() + 900000).toISOString() : null })
      if (changed.error || !changed.data) return fail('Thiết lập vừa thay đổi. Vui lòng thử lại.', 409)
      return correct ? reply(unwrap()) : fail('Mã PIN chưa đúng.', 401)
    }
    if (action === 'reset') {
      if (!row) return fail('Bạn chưa tạo mã PIN.', 409)
      if (!user.email || typeof password !== 'string' || password.length > 1024) return fail('Cần xác nhận mật khẩu tài khoản SenExam.', 400)
      const auth = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      })
      const verified = await auth.auth.signInWithPassword({ email: user.email, password })
      if (verified.error || verified.data.user?.id !== user.id) return fail('Không xác minh được mật khẩu tài khoản.', 403)
      await auth.auth.signOut({ scope: 'local' })
      const reused = history.find(matches)
      if (reused) return fail('Bạn đã dùng mã PIN này vào ngày ' + new Date(reused.date).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) + '.', 409)
      const secret = unwrap()
      const changed = await update({ history: [{ hash: hash.toString('hex'), date: now.toISOString() }, ...history].slice(0, 5), attempts: 0, blocked_until: null })
      return changed.data ? reply(secret) : fail('Chưa thể đổi PIN. Vui lòng thử lại.', 409)
    }
    if (row) return fail('Mã PIN đã được tạo. Hãy tải lại để mở khóa.', 409)
    const existing = await db.from('chat_history_vault').select('ciphertext,iv').eq('user_id', user.id).eq('event_id', 'config').maybeSingle()
    if (existing.error) return fail('Chưa thể kiểm tra kho lịch sử.', 503)
    if (existing.data && (typeof legacy !== 'string' || legacy.length < 12 || legacy.length > 1024)) {
      return fail('Nhập mật khẩu đồng bộ cũ để giữ lịch sử đã sao lưu.', 400)
    }
    const secret = existing.data ? legacy as string : randomBytes(32).toString('base64url')
    if (existing.data) {
      const oldKey = await deriveLegacyKey(secret, 'sen-chat-history-v1:' + user.id, 600000, 32, 'sha256')
      try {
        const bytes = Buffer.from(existing.data.ciphertext, 'base64')
        const oldCipher = createDecipheriv('aes-256-gcm', oldKey, Buffer.from(existing.data.iv, 'base64'))
        oldCipher.setAAD(Buffer.from(user.id + ':config'))
        oldCipher.setAuthTag(bytes.subarray(-16))
        const valid = Buffer.concat([oldCipher.update(bytes.subarray(0, -16)), oldCipher.final()]).toString() === 'sen-chat-history-v1'
        if (!valid) return fail('Mật khẩu đồng bộ cũ chưa đúng.', 400)
      } catch { return fail('Mật khẩu đồng bộ cũ chưa đúng.', 400) }
    }
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', key, iv)
    const data = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()])
    const wrapped_secret = [iv, cipher.getAuthTag(), data].map((part) => part.toString('base64url')).join('.')
    const saved = await db.from(table).insert({ user_id: user.id, wrapped_secret, key_source: keySource, history: [{ hash: hash.toString('hex'), date: now.toISOString() }], revision })
    return saved.error ? fail('Chưa thể tạo PIN. Vui lòng thử lại.', 409) : reply(secret)
  } catch {
    return fail('Chưa thể mở khóa lịch sử Sen Chat.', 503)
  }
}
