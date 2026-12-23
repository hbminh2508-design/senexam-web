import { NextResponse } from 'next/server'
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabaseAdmin'
import { getPlanByGroup, generateOrderCode, buildVietQrUrl, isSameActivePlan, type PlanGroup } from '@/lib/vipMembership'
import { createPayosPaymentLink, generatePayosOrderCode, getPayosConfig } from '@/lib/payos'

export const dynamic = 'force-dynamic'

const ORDER_TTL_MINUTES = 15

const ORDER_CODE_PREFIX: Record<PlanGroup, 'SENVIP' | 'SENPREM' | 'SENLITE' | 'SENPLUS' | 'SENONE' | 'SENONEL'> = {
  vip: 'SENVIP',
  premium: 'SENPREM',
  lite: 'SENLITE',
  premium_plus: 'SENPLUS',
  sen_one: 'SENONE',
  sen_one_lite: 'SENONEL',
}

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request)
    if (!user) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })

    const { planCode, planGroup } = await request.json()
    const validGroups: PlanGroup[] = ['vip', 'premium', 'lite', 'premium_plus', 'sen_one', 'sen_one_lite']
    const group: PlanGroup = validGroups.includes(planGroup) ? planGroup : 'vip'
    const plan = getPlanByGroup(group, planCode)
    if (!plan) return NextResponse.json({ error: 'Gói không hợp lệ' }, { status: 400 })

    const supabaseAdmin = getSupabaseAdmin()
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('vip_expires_at, plan_tier, vip_plan_code')
      .eq('id', user.id)
      .maybeSingle()

    if (isSameActivePlan(profile, group, plan.code)) {
      return NextResponse.json(
        { error: 'Bạn đang sử dụng gói này. Bạn chỉ có thể nâng cấp hoặc chuyển sang gói khác, không thể đăng ký lại gói đang dùng.' },
        { status: 400 }
      )
    }

    const payosCfg = getPayosConfig('default')
    const bankBin = process.env.VIETQR_BANK_BIN
    const accountNo = process.env.VIETQR_ACCOUNT_NO
    const accountName = process.env.VIETQR_ACCOUNT_NAME
    if (!payosCfg && (!bankBin || !accountNo || !accountName)) {
      return NextResponse.json({ error: 'Hệ thống thanh toán PayOS chưa được cấu hình' }, { status: 503 })
    }

    const orderCode = generateOrderCode(ORDER_CODE_PREFIX[group])
    const expiresAtMs = Date.now() + ORDER_TTL_MINUTES * 60 * 1000
    const expiresAt = new Date(expiresAtMs).toISOString()

    let qrUrl = ''
    let checkoutUrl = ''
    let payosOrderCode: number | null = null

    if (payosCfg) {
      const origin = new URL(request.url).origin
      const numericCode = generatePayosOrderCode()
      const payos = await createPayosPaymentLink({
        channel: 'default',
        orderCode: numericCode,
        amount: plan.priceVnd,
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
        amountVnd: plan.priceVnd,
        addInfo: orderCode,
      })
    }

    const { data: order, error } = await supabaseAdmin
      .from('vip_orders')
      .insert({
        user_id: user.id,
        plan_group: group,
        plan_code: plan.code,
        order_code: orderCode,
        amount_vnd: plan.priceVnd,
        status: 'pending',
        sepay_id: payosOrderCode ? `payos:${payosOrderCode}` : null,
        expires_at: expiresAt,
      })
      .select('*')
      .single()

    if (error) throw error

    return NextResponse.json({ order, qrUrl, checkoutUrl, payosOrderCode, provider: 'payos' })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Lỗi tạo đơn hàng' }, { status: 500 })
  }
}
