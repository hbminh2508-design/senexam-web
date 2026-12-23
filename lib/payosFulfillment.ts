import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getPlanByGroup, extendVipExpiry, type PlanGroup, type VipPlanCode } from '@/lib/vipMembership'
import {
  applyVipPurchasePerks,
  applyPremiumPurchasePerks,
  applyPremiumPlusPurchasePerks,
  applySenOnePurchasePerks,
  applySenOneLitePurchasePerks,
} from '@/lib/vipSenaiGift'
import { updateStudentPayment } from '@/lib/nopQuyLopStore'

const ORDER_CODE_RE = /(SENVIP|SENCASH|SCM|SENPREM|SENLITE|SENONEL|SENONE|SENPLUS|NOPQUY)[A-Z0-9]{4,12}/
const ME2_CODE_RE = /(?:ME2|TESTMINH|TEST-MINH)[A-Z0-9-]{4,18}/

export interface PayosPaymentEvent {
  payosOrderCode: string
  amount: number
  description: string
  reference?: string
  rawPayload: any
}

export async function fulfillVipOrder(
  supabaseAdmin: ReturnType<typeof getSupabaseAdmin>,
  order: any,
  ev: PayosPaymentEvent
) {
  if (!order) return { ignored: 'order_not_found' }
  if (order.status !== 'pending') return { ignored: 'order_not_pending' }
  if (ev.amount < order.amount_vnd) return { ignored: 'amount_mismatch' }

  const planGroup: PlanGroup = (order.plan_group as PlanGroup) || 'vip'
  const plan = getPlanByGroup(planGroup, order.plan_code)
  if (!plan) throw new Error('Unknown plan on order')

  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('vip_expires_at')
    .eq('id', order.user_id)
    .maybeSingle()

  const newExpiresAt = extendVipExpiry(profile?.vip_expires_at, plan.durationDays)

  await supabaseAdmin
    .from('vip_orders')
    .update({
      status: 'paid',
      paid_at: new Date().toISOString(),
      sepay_id: ev.reference || `payos:${ev.payosOrderCode}`,
      raw_webhook: ev.rawPayload,
    })
    .eq('id', order.id)

  await supabaseAdmin
    .from('profiles')
    .update({ vip_expires_at: newExpiresAt, vip_plan_code: plan.code, plan_tier: planGroup })
    .eq('id', order.user_id)

  if (planGroup === 'vip') await applyVipPurchasePerks(supabaseAdmin, order.user_id, plan.code as VipPlanCode, newExpiresAt)
  else if (planGroup === 'premium') await applyPremiumPurchasePerks(supabaseAdmin, order.user_id, plan.code as VipPlanCode, newExpiresAt)
  else if (planGroup === 'premium_plus') await applyPremiumPlusPurchasePerks(supabaseAdmin, order.user_id, plan.code as VipPlanCode, newExpiresAt)
  else if (planGroup === 'sen_one') await applySenOnePurchasePerks(supabaseAdmin, order.user_id, newExpiresAt)
  else if (planGroup === 'sen_one_lite') await applySenOneLitePurchasePerks(supabaseAdmin, order.user_id, newExpiresAt)

  return { success: true, type: 'vip_order', orderId: order.id }
}

export async function fulfillSenCashOrder(
  supabaseAdmin: ReturnType<typeof getSupabaseAdmin>,
  order: any,
  ev: PayosPaymentEvent
) {
  if (!order) return { ignored: 'order_not_found' }
  if (order.status !== 'pending') return { ignored: 'order_not_pending' }
  if (ev.amount < order.amount_vnd) return { ignored: 'amount_mismatch' }

  const isMobile = String(order.order_code || '').startsWith('SCM')

  if (isMobile) {
    try {
      const { data: userAuth } = await supabaseAdmin.auth.admin.getUserById(order.user_id)
      const currentScm = Number(userAuth?.user?.user_metadata?.sencash_mobile_balance) || 0
      const newScm = currentScm + order.sencash_amount
      await supabaseAdmin.auth.admin.updateUserById(order.user_id, {
        user_metadata: {
          ...(userAuth?.user?.user_metadata || {}),
          sencash_mobile_balance: newScm,
        },
      })
      try {
        await supabaseAdmin
          .from('profiles')
          .update({ sencash_mobile_balance: newScm, scm_balance: newScm })
          .eq('id', order.user_id)

        await supabaseAdmin.from('mobile_sencash_transactions').insert({
          user_id: order.user_id,
          amount: order.sencash_amount,
          balance_after: newScm,
          transaction_type: 'topup',
          description: `Nạp Cash Mobile qua PayOS (${order.order_code})`,
          reference_id: order.id,
        })
      } catch {}
    } catch (err: any) {
      console.warn('Mobile SCm credit notice:', err?.message)
    }
  } else {
    const { error: rpcError } = await supabaseAdmin.rpc('adjust_sencash_balance', {
      p_user_id: order.user_id,
      p_delta: order.sencash_amount,
      p_reason: 'topup',
      p_reference: order.id,
    })
    if (rpcError) throw rpcError
  }

  await supabaseAdmin
    .from('sencash_topup_orders')
    .update({
      status: 'paid',
      paid_at: new Date().toISOString(),
      sepay_id: ev.reference || `payos:${ev.payosOrderCode}`,
      raw_webhook: ev.rawPayload,
    })
    .eq('id', order.id)

  return { success: true, type: 'sencash_topup', orderId: order.id }
}

export async function fulfillClassFundOrder(
  supabaseAdmin: ReturnType<typeof getSupabaseAdmin>,
  order: any,
  ev: PayosPaymentEvent
) {
  if (!order) return { ignored: 'order_not_found' }
  if (order.status !== 'pending') return { ignored: 'order_not_pending' }
  if (ev.amount < order.amount_vnd) return { ignored: 'amount_mismatch' }

  await supabaseAdmin
    .from('class_fund_payments')
    .update({
      status: 'paid',
      paid_at: new Date().toISOString(),
      sepay_id: ev.reference || `payos:${ev.payosOrderCode}`,
      raw_webhook: ev.rawPayload,
    })
    .eq('id', order.id)

  await updateStudentPayment(order.fund_id, order.student_id, true, order.order_code)
  return { success: true, type: 'class_fund_payment', student_id: order.student_id, fund_id: order.fund_id }
}

/**
 * Matches an incoming PayOS payment event to class_fund_payments, sencash_topup_orders, or vip_orders
 * using either the numeric PayOS orderCode (stored in sepay_id as `payos:<num>` or in order_code)
 * or the order code inside PayOS `description`.
 */
export async function processPayosPaymentEvent(ev: PayosPaymentEvent) {
  const supabaseAdmin = getSupabaseAdmin()
  const descUpper = String(ev.description || '').toUpperCase()
  const payosTag = `payos:${ev.payosOrderCode}`

  const codeMatch = descUpper.match(ORDER_CODE_RE)?.[0] || descUpper.match(ME2_CODE_RE)?.[0] || ''

  // 1. Check class_fund_payments first (by payosTag or order_code)
  {
    const { data: fundOrder } = await supabaseAdmin
      .from('class_fund_payments')
      .select('*')
      .or(
        codeMatch
          ? `sepay_id.eq.${payosTag},order_code.eq.${ev.payosOrderCode},order_code.eq.${codeMatch}`
          : `sepay_id.eq.${payosTag},order_code.eq.${ev.payosOrderCode}`
      )
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (fundOrder) {
      return await fulfillClassFundOrder(supabaseAdmin, fundOrder, ev)
    }
  }

  // 2. Check sencash_topup_orders
  {
    const { data: cashOrder } = await supabaseAdmin
      .from('sencash_topup_orders')
      .select('*')
      .or(
        codeMatch
          ? `sepay_id.eq.${payosTag},order_code.eq.${ev.payosOrderCode},order_code.eq.${codeMatch}`
          : `sepay_id.eq.${payosTag},order_code.eq.${ev.payosOrderCode}`
      )
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (cashOrder) {
      return await fulfillSenCashOrder(supabaseAdmin, cashOrder, ev)
    }
  }

  // 3. Check vip_orders
  {
    const { data: vipOrder } = await supabaseAdmin
      .from('vip_orders')
      .select('*')
      .or(
        codeMatch
          ? `sepay_id.eq.${payosTag},order_code.eq.${ev.payosOrderCode},order_code.eq.${codeMatch}`
          : `sepay_id.eq.${payosTag},order_code.eq.${ev.payosOrderCode}`
      )
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (vipOrder) {
      return await fulfillVipOrder(supabaseAdmin, vipOrder, ev)
    }
  }

  return { ignored: 'order_not_found' }
}
