import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { sendNotification } from 'web-push'

export const chatUuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i

export function chatDb() {
  // These chat tables predate the generated application DB types.
  return getSupabaseAdmin() as import('@supabase/supabase-js').SupabaseClient
}

export async function chatAudience(sender: string, conversation: string, recipient?: string, inboxOnly = false) {
  const db = chatDb()
  if (recipient) {
    if (!chatUuid.test(recipient) || recipient === sender) return []
    const { data, error } = await db.from('chat_friendships').select('status').or(
      `and(user_id.eq.${sender},friend_id.eq.${recipient}),and(user_id.eq.${recipient},friend_id.eq.${sender})`
    )
    if (error) throw error
    if (data.some(row => row.status === 'blocked')) return []
    if (data.some(row => row.status === 'accepted')) return [recipient]
    if (!inboxOnly) return []
    const { data: pref } = await db.from('sen_social').select('open_chat').eq('user_id', recipient).maybeSingle()
    return pref?.open_chat === true ? [recipient] : []
  }
  if (!chatUuid.test(conversation)) return []
  const [{ data: group, error }, { data: members, error: membershipError }] = await Promise.all([
    db.from('chat_conversations').select('type').eq('id', conversation).maybeSingle(),
    db.from('chat_members').select('user_id').eq('conversation_id', conversation),
  ])
  if (error || membershipError) throw error || membershipError
  if (group?.type !== 'group' || !members.some((row) => row.user_id === sender)) return []
  return members.map((row) => row.user_id as string).filter((id) => id !== sender)
}

export function webPushConfig() {
  const publicKey = process.env.SEN_CHAT_VAPID_PUBLIC_KEY
  const privateKey = process.env.SEN_CHAT_VAPID_PRIVATE_KEY
  const subject = process.env.SEN_CHAT_VAPID_SUBJECT
  return publicKey && privateKey && subject ? { publicKey, privateKey, subject } : null
}

export async function sendChatPush(
  users: string[],
  notification: { kind: 'call' | 'message'; conversation: string; callId?: string; expiresAt?: string },
) {
  const vapidDetails = webPushConfig()
  if (!users.length) return
  const db = chatDb()
  const { data: mutes } = await db.from('chat_notification_mutes').select('user_id')
    .eq('conversation_key', notification.conversation).in('user_id', users)
  const muted = new Set(mutes?.map((row) => row.user_id))
  const audience = users.filter((user) => !muted.has(user))
  if (!audience.length) return
  if (notification.kind === 'call') await notifyApple(audience, notification.expiresAt).catch(() => {})
  if (!vapidDetails) return
  const { data } = await db.from('chat_web_push_subscriptions')
    .select('endpoint, keys, user_id').in('user_id', audience)
  for (let offset = 0; offset < (data?.length || 0); offset += 25) {
    await Promise.all((data || []).slice(offset, offset + 25).map(async (subscription) => {
      try {
        await sendNotification(
          subscription,
          JSON.stringify({ ...notification, user: subscription.user_id }),
          { vapidDetails, TTL: notification.kind === 'call' ? 45 : 3600, timeout: 4000 },
        )
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode
        if (status === 404 || status === 410) {
          await db.from('chat_web_push_subscriptions').delete()
            .eq('endpoint', subscription.endpoint).eq('user_id', subscription.user_id)
        }
      }
    }))
  }
}

async function notifyApple(users: string[], expiresAt?: string) {
  const { APNS_KEY_ID: kid, APNS_TEAM_ID: iss, APNS_PRIVATE_KEY: pem, APNS_TOPIC: topic } = process.env
  if (!kid || !iss || !pem || !topic) return
  const { data } = await chatDb().from('sen_ios_calls').select('device').in('user_id', users)
  if (!data?.length) return
  const { sign } = await import('node:crypto')
  const { connect } = await import('node:http2')
  const encode = (x: object) => Buffer.from(JSON.stringify(x)).toString('base64url')
  const unsigned = encode({ alg: 'ES256', kid }) + '.' + encode({ iss, iat: Math.floor(Date.now()/1000) })
  const jwt = unsigned + '.' + sign('sha256', Buffer.from(unsigned), {
    key: pem.replace(/\\n/g, '\n'), dsaEncoding: 'ieee-p1363',
  }).toString('base64url')
  const client = connect(process.env.APNS_SANDBOX === 'true' ? 'https://api.sandbox.push.apple.com' : 'https://api.push.apple.com')
  client.on('error', () => client.destroy())
  client.setTimeout(4500, () => client.destroy())
  try {
    await Promise.allSettled(data.map(({device}) => new Promise<void>((resolve) => {
      const req = client.request({
        ':method':'POST', ':path':'/3/device/'+device,
        authorization:'bearer '+jwt, 'apns-topic':topic, 'apns-push-type':'alert',
        'apns-priority':'10', 'apns-expiration':String(Math.floor((Date.parse(expiresAt || '') || Date.now()+30000)/1000)),
      })
      req.on('error', () => resolve())
      req.on('close', () => resolve())
      req.on('response', h => {
        if(h[':status'] === 410) void chatDb().from('sen_ios_calls').delete().eq('device',device).then(()=>{})
      })
      req.resume()
      req.end(JSON.stringify({aps:{alert:{title:'Sen Chat',body:'Có cuộc gọi đến. Mở để trả lời.'},sound:'default'}}))
    })))
  } finally { client.close() }
}
