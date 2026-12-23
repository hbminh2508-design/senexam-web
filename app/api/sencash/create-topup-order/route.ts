import { NextResponse } from 'next/server'
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabaseAdmin'
import { generateOrderCode, buildVietQrUrl, ORDER_TTL_MINUTES } from '@/lib/vipMembership'
import { isValidTopupAmount, vndToSenCash } from '@/lib/senCash'
import { createPayosPaymentLink, generatePayosOrderCode, getPayosConfig } from '@/lib/payos'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request)
    if (!user) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })

    const { amountVnd, platform } = await request.json()
    if (!isValidTopupAmount(amountVnd)) {
      return NextResponse.json({ error: 'Số tiền nạp phải là bội số của 1.000đ, tối thiểu 1.000đ' }, { status: 400 })
    }

    const payosCfg = getPayosConfig('default')
    const bankBin = process.env.VIETQR_BANK_BIN
    const accountNo = process.env.VIETQR_ACCOUNT_NO
    const accountName = process.env.VIETQR_ACCOUNT_NAME
    if (!payosCfg && (!bankBin || !accountNo || !accountName)) {
      return NextResponse.json({ error: 'Hệ thống thanh toán PayOS chưa được cấu hình' }, { status: 503 })
    }

    const isMobile = platform === 'mobile'
    const prefix = isMobile ? 'SCM' : 'SENCASH'
    const orderCode = generateOrderCode(prefix)
    const expiresAtMs = Date.now() + ORDER_TTL_MINUTES * 60 * 1000
    const expiresAt = new Date(expiresAtMs).toISOString()
    const sencashAmount = isMobile ? Math.floor(amountVnd / 100) : vndToSenCash(amountVnd)

    let qrUrl = ''
    let checkoutUrl = ''
    let payosOrderCode: number | null = null

    if (payosCfg) {
      const origin = new URL(request.url).origin
      const numericCode = generatePayosOrderCode()
      const payos = await createPayosPaymentLink({
        channel: 'default',
        orderCode: numericCode,
        amount: amountVnd,
        description: orderCode.slice(0, 25),
        returnUrl: `${origin}/new-pay?paid=1&code=${encodeURIComponent(orderCode)}`,
        cancelUrl: `${origin}/new-pay?cancelled=1`,
        expiredAt: Math.floor(expiresAtMs / 1000),
      })
      payosOrderCode = payos.orderCode
      checkoutUrl = payos.checkoutUrl
      qrUrl = payos.qrUrl
    } else if (bankBin && accountNo && accountName) {
      qrUrl = buildVietQrUrl({
        bankBin,
        accountNo,
        accountName,
        amountVnd,
        addInfo: orderCode,
      })
    }

    const { data: order, error } = await getSupabaseAdmin()
      .from('sencash_topup_orders')
      .insert({
        user_id: user.id,
        order_code: orderCode,
        amount_vnd: amountVnd,
        sencash_amount: sencashAmount,
        status: 'pending',
        sepay_id: payosOrderCode ? `payos:${payosOrderCode}` : null,
        expires_at: expiresAt,
      })
      .select('*')
      .single()

    if (error) throw error

    return NextResponse.json({ order, qrUrl, checkoutUrl, payosOrderCode, provider: 'payos' })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Lỗi tạo đơn nạp SenCash' }, { status: 500 })
  }
}
