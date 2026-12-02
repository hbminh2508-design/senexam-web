import { NextResponse } from 'next/server'
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabaseAdmin'

export const dynamic = 'force-dynamic'

const contactRateLimit = new Map<string, number[]>()

function checkContactRateLimit(userId: string, maxReqs = 20, windowMs = 60 * 1000) {
  const now = Date.now()
  const list = (contactRateLimit.get(userId) || []).filter((t) => now - t < windowMs)
  if (list.length >= maxReqs) {
    return { allowed: false, retryAfter: Math.ceil((list[0] + windowMs - now) / 1000) }
  }
  list.push(now)
  contactRateLimit.set(userId, list)
  return { allowed: true }
}

/**
 * GET /api/cong-dong/trao-doi-size-ao/[id]/contact
 * Bảo vệ thông tin liên hệ:
 * - Bắt buộc đăng nhập
 * - Rate limit chống thu thập số điện thoại hàng loạt
 * - Xác minh bài đăng đang active & không bị admin ẩn (!is_hidden)
 */
export async function GET(
  request: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: 'Vui lòng đăng nhập để xem thông tin liên hệ.' }, { status: 401 })
    }

    const rate = checkContactRateLimit(user.id)
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Bạn đã xem quá nhiều thông tin liên hệ. Vui lòng thử lại sau ${rate.retryAfter} giây.` },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfter) } }
      )
    }

    const { id } = await props.params
    if (!id) {
      return NextResponse.json({ error: 'Thiếu ID bài đăng' }, { status: 400 })
    }

    const db: any = getSupabaseAdmin()
    const { data: exchange } = await db
      .from('community_shirt_exchanges')
      .select('id, user_id, current_size, desired_size, note, status, is_hidden')
      .eq('id', id)
      .maybeSingle()

    if (!exchange) {
      return NextResponse.json({ error: 'Không tìm thấy nguyện vọng trao đổi áo.' }, { status: 404 })
    }

    if ((exchange.status !== 'active' || exchange.is_hidden) && exchange.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Nguyện vọng này đã hoàn thành, đã hủy hoặc đang bị ẩn kiểm duyệt.' },
        { status: 403 }
      )
    }

    const { data: contact, error: contactErr } = await db
      .from('community_exchange_contacts')
      .select('exchange_id, full_name, class_name, phone_number, consent_at')
      .eq('exchange_id', id)
      .maybeSingle()

    if (contactErr || !contact) {
      return NextResponse.json({ error: 'Không tìm thấy thông tin liên hệ của bài đăng.' }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      contact: {
        ...contact,
        current_size: exchange.current_size,
        desired_size: exchange.desired_size,
        note: exchange.note,
      },
      notice: 'Thông tin liên hệ chỉ được sử dụng cho mục đích trao đổi áo.',
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi máy chủ' }, { status: 500 })
  }
}
