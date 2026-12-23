import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function POST() {
  return NextResponse.json(
    {
      error: 'SePay đã ngừng sử dụng. Hệ thống đã chuyển hoàn toàn sang PayOS (/api/payment/payos-webhook).',
      provider: 'payos',
    },
    { status: 410 }
  )
}
