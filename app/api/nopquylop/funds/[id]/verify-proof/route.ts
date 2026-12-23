import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function POST() {
  return NextResponse.json(
    {
      error: 'Phương thức gửi ảnh minh chứng cũ đã ngừng sử dụng. Hệ thống hiện xác minh thanh toán tự động 100% qua PayOS.',
      provider: 'payos',
    },
    { status: 410 }
  )
}
