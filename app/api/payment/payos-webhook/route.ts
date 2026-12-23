import { NextResponse } from 'next/server'
import { getAllPayosChecksumKeys, verifyPayosWebhookSignature } from '@/lib/payos'
import { processPayosPaymentEvent } from '@/lib/payosFulfillment'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json({ ok: true, provider: 'payos', status: 'ready' })
}

export async function POST(request: Request) {
  let payload: any = null
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 })
  }

  // PayOS sends a verification webhook ping when saving the webhook URL in PayOS Dashboard
  const data = payload?.data
  if (
    !data ||
    data.orderCode === 123 ||
    String(data.description || '').toLowerCase().includes('ma giao dich thu nghiem')
  ) {
    return NextResponse.json({ success: true, verified: true, ping: true })
  }

  const checksumKeys = getAllPayosChecksumKeys()
  if (checksumKeys.length === 0) {
    return NextResponse.json(
      { error: 'PAYOS_CHECKSUM_KEY chưa được cấu hình trên máy chủ.' },
      { status: 503 }
    )
  }

  const signature = String(payload?.signature || '')
  const isValid = checksumKeys.some((key) => verifyPayosWebhookSignature(data, signature, key))
  if (!isValid) {
    return NextResponse.json({ error: 'Invalid PayOS webhook signature' }, { status: 401 })
  }

  if (payload?.code !== '00' && payload?.success !== true) {
    return NextResponse.json({ success: true, ignored: 'not_paid_status' })
  }

  try {
    const result = await processPayosPaymentEvent({
      payosOrderCode: String(data.orderCode || ''),
      amount: Number(data.amount || 0),
      description: String(data.description || ''),
      reference: data.reference ? String(data.reference) : undefined,
      rawPayload: payload,
    })
    return NextResponse.json({ success: true, provider: 'payos', ...result })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Lỗi xử lý webhook PayOS' },
      { status: 500 }
    )
  }
}
