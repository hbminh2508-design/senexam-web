import crypto from 'crypto'

export type PayosChannel = 'default' | 'nopquylop'

export interface PayosConfig {
  clientId: string
  apiKey: string
  checksumKey: string
}

export interface PayosCreateLinkInput {
  channel?: PayosChannel
  orderCode: number
  amount: number
  description: string
  returnUrl: string
  cancelUrl: string
  expiredAt?: number
  buyerName?: string
}

export interface PayosCreateLinkResult {
  bin: string
  accountNumber: string
  accountName: string
  amount: number
  description: string
  orderCode: number
  currency: string
  paymentLinkId: string
  status: string
  checkoutUrl: string
  qrCode: string
  qrUrl: string
}

const PAYOS_API_BASE = 'https://api-merchant.payos.vn'

export function getPayosConfig(channel: PayosChannel = 'default'): PayosConfig | null {
  if (channel === 'nopquylop') {
    const cId = process.env.NOPQUYLOP_PAYOS_CLIENT_ID || process.env.PAYOS_CLIENT_ID || ''
    const aKey = process.env.NOPQUYLOP_PAYOS_API_KEY || process.env.PAYOS_API_KEY || ''
    const cKey = process.env.NOPQUYLOP_PAYOS_CHECKSUM_KEY || process.env.PAYOS_CHECKSUM_KEY || ''
    if (cId && aKey && cKey) {
      return { clientId: cId.trim(), apiKey: aKey.trim(), checksumKey: cKey.trim() }
    }
    return null
  }

  const clientId = (process.env.PAYOS_CLIENT_ID || '').trim()
  const apiKey = (process.env.PAYOS_API_KEY || '').trim()
  const checksumKey = (process.env.PAYOS_CHECKSUM_KEY || '').trim()
  if (!clientId || !apiKey || !checksumKey) return null
  return { clientId, apiKey, checksumKey }
}

export function getAllPayosChecksumKeys(): string[] {
  const keys = new Set<string>()
  if (process.env.PAYOS_CHECKSUM_KEY?.trim()) keys.add(process.env.PAYOS_CHECKSUM_KEY.trim())
  if (process.env.NOPQUYLOP_PAYOS_CHECKSUM_KEY?.trim()) keys.add(process.env.NOPQUYLOP_PAYOS_CHECKSUM_KEY.trim())
  return Array.from(keys)
}

/**
 * PayOS requires `orderCode` to be a unique positive integer <= 9007199254740991.
 * Produces a 12-digit numeric code (timestamp ms mod 1e9 + 3 random digits).
 */
export function generatePayosOrderCode(): number {
  const tsPart = Date.now() % 1_000_000_000
  const randPart = crypto.randomInt(100, 999)
  return tsPart * 1000 + randPart
}

/**
 * PayOS v2 create-payment signature:
 * HMAC-SHA256 over `amount=...&cancelUrl=...&description=...&orderCode=...&returnUrl=...`
 */
export function signPayosCreatePayment(
  params: {
    amount: number
    cancelUrl: string
    description: string
    orderCode: number
    returnUrl: string
  },
  checksumKey: string
): string {
  const raw = `amount=${params.amount}&cancelUrl=${params.cancelUrl}&description=${params.description}&orderCode=${params.orderCode}&returnUrl=${params.returnUrl}`
  return crypto.createHmac('sha256', checksumKey).update(raw).digest('hex')
}

function sortObjDeep(obj: Record<string, any>): Record<string, any> {
  return Object.keys(obj)
    .sort()
    .reduce<Record<string, any>>((acc, key) => {
      acc[key] = obj[key]
      return acc
    }, {})
}

export function buildPayosWebhookQueryString(data: Record<string, any>): string {
  return Object.keys(data)
    .sort()
    .map((key) => {
      let val = data[key]
      if (val === null || val === undefined || val === 'null' || val === 'undefined') {
        val = ''
      } else if (Array.isArray(val)) {
        val = JSON.stringify(val.map((item) => (item && typeof item === 'object' ? sortObjDeep(item) : item)))
      } else if (typeof val === 'object') {
        val = JSON.stringify(sortObjDeep(val))
      }
      return `${key}=${val}`
    })
    .join('&')
}

export function verifyPayosWebhookSignature(
  data: Record<string, any> | null | undefined,
  signature: string | null | undefined,
  checksumKey: string
): boolean {
  if (!data || !signature || !checksumKey) return false
  const expected = crypto
    .createHmac('sha256', checksumKey)
    .update(buildPayosWebhookQueryString(data))
    .digest('hex')
  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(String(signature).trim().toLowerCase(), 'utf8')
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

export function buildPayosQrImageUrl(qrCode: string): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(qrCode)}`
}

export async function createPayosPaymentLink(
  input: PayosCreateLinkInput
): Promise<PayosCreateLinkResult> {
  const cfg = getPayosConfig(input.channel || 'default')
  if (!cfg) {
    throw new Error('PayOS chưa được cấu hình (thiếu PAYOS_CLIENT_ID / PAYOS_API_KEY / PAYOS_CHECKSUM_KEY).')
  }

  // PayOS description limit is 25 chars for non-linked bank accounts
  const description = String(input.description || '').trim().slice(0, 25)
  const amount = Math.round(Number(input.amount))
  const signature = signPayosCreatePayment(
    {
      amount,
      cancelUrl: input.cancelUrl,
      description,
      orderCode: input.orderCode,
      returnUrl: input.returnUrl,
    },
    cfg.checksumKey
  )

  const body: Record<string, any> = {
    orderCode: input.orderCode,
    amount,
    description,
    returnUrl: input.returnUrl,
    cancelUrl: input.cancelUrl,
    signature,
  }
  if (input.expiredAt) body.expiredAt = input.expiredAt
  if (input.buyerName) body.buyerName = input.buyerName

  const res = await fetch(`${PAYOS_API_BASE}/v2/payment-requests`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-client-id': cfg.clientId,
      'x-api-key': cfg.apiKey,
    },
    body: JSON.stringify(body),
    cache: 'no-store',
  })

  const json = await res.json().catch(() => null)
  if (!res.ok || !json || json.code !== '00' || !json.data) {
    throw new Error(json?.desc || json?.message || `PayOS trả lỗi (${res.status})`)
  }

  const d = json.data
  return {
    bin: String(d.bin || ''),
    accountNumber: String(d.accountNumber || ''),
    accountName: String(d.accountName || ''),
    amount: Number(d.amount || amount),
    description: String(d.description || description),
    orderCode: Number(d.orderCode || input.orderCode),
    currency: String(d.currency || 'VND'),
    paymentLinkId: String(d.paymentLinkId || ''),
    status: String(d.status || 'PENDING'),
    checkoutUrl: String(d.checkoutUrl || ''),
    qrCode: String(d.qrCode || ''),
    qrUrl: d.qrCode ? buildPayosQrImageUrl(String(d.qrCode)) : '',
  }
}

export async function getPayosPaymentInfo(
  orderCode: number | string,
  channel: PayosChannel = 'default'
): Promise<{ status: string; amount: number; amountPaid: number; raw: any } | null> {
  const cfg = getPayosConfig(channel)
  if (!cfg) return null

  try {
    const res = await fetch(`${PAYOS_API_BASE}/v2/payment-requests/${encodeURIComponent(String(orderCode))}`, {
      method: 'GET',
      headers: {
        'x-client-id': cfg.clientId,
        'x-api-key': cfg.apiKey,
      },
      cache: 'no-store',
    })
    const json = await res.json().catch(() => null)
    if (!res.ok || !json || json.code !== '00' || !json.data) return null
    return {
      status: String(json.data.status || 'PENDING').toUpperCase(),
      amount: Number(json.data.amount || 0),
      amountPaid: Number(json.data.amountPaid || 0),
      raw: json.data,
    }
  } catch {
    return null
  }
}
