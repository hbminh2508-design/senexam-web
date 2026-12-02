import { NextResponse } from 'next/server'
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabaseAdmin'
import {
  SHIRT_SIZES,
  isValidShirtSize,
  validateShirtExchangeInput,
  rankExchangesWithSmartMatch,
  isPerfectShirtMatch,
  buildMatchDedupeKey,
} from '@/lib/shirtExchange'

export const dynamic = 'force-dynamic'

const postRateLimit = new Map<string, number[]>()

function checkPostRateLimit(userId: string, maxReqs = 5, windowMs = 5 * 60 * 1000) {
  const now = Date.now()
  const list = (postRateLimit.get(userId) || []).filter((t) => now - t < windowMs)
  if (list.length >= maxReqs) {
    return { allowed: false, retryAfter: Math.ceil((list[0] + windowMs - now) / 1000) }
  }
  list.push(now)
  postRateLimit.set(userId, list)
  return { allowed: true }
}

/**
 * GET /api/cong-dong/trao-doi-size-ao
 * Danh sách công khai (KHÔNG BAO GIỜ trả về thông tin liên hệ / số điện thoại).
 */
export async function GET(request: Request) {
  try {
    const db: any = getSupabaseAdmin()
    const user = await getUserFromRequest(request)
    const { searchParams } = new URL(request.url)

    const currentSize = searchParams.get('currentSize')?.trim().toUpperCase() || ''
    const desiredSize = searchParams.get('desiredSize')?.trim().toUpperCase() || ''
    const onlyMatch = searchParams.get('onlyMatch') === '1' || searchParams.get('onlyMatch') === 'true'
    const sort = searchParams.get('sort') === 'oldest' ? 'oldest' : 'newest'
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1)
    const limit = Math.min(50, Math.max(6, parseInt(searchParams.get('limit') || '18', 10) || 18))

    // 1. Tính số lượng áo đang đăng theo từng size đang có (chỉ active & !is_hidden)
    const { data: allActiveRows } = await db
      .from('community_shirt_exchanges')
      .select('id, user_id, current_size, desired_size, note, status, is_hidden, created_at, updated_at, completed_at')
      .eq('status', 'active')
      .eq('is_hidden', false)
      .order('created_at', { ascending: sort === 'oldest' })

    const activeRows = allActiveRows || []

    const sizeCounts: Record<string, number> = {}
    for (const s of SHIRT_SIZES) sizeCounts[s] = 0
    for (const row of activeRows) {
      if (sizeCounts[row.current_size] !== undefined) {
        sizeCounts[row.current_size] += 1
      }
    }

    // 2. Lấy nguyện vọng active & kiểm tra tài khoản đã từng đăng tin chưa (mỗi tài khoản chỉ đăng 1 lần)
    const myActiveExchange = user
      ? activeRows.find((r: any) => r.user_id === user.id) || null
      : null

    let hasPostedBefore = Boolean(myActiveExchange)
    if (user && !hasPostedBefore) {
      const { count: myTotalCount } = await db
        .from('community_shirt_exchanges')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .in('status', ['active', 'completed'])
      hasPostedBefore = Boolean(myTotalCount && myTotalCount > 0)
    }

    // 3. Áp dụng bộ lọc
    let filtered = activeRows
    if (isValidShirtSize(currentSize)) {
      filtered = filtered.filter((r: any) => r.current_size === currentSize)
    }
    if (isValidShirtSize(desiredSize)) {
      filtered = filtered.filter((r: any) => r.desired_size === desiredSize)
    }

    // 4. Gắn nhãn & ưu tiên Smart Matching lên đầu
    let ranked = rankExchangesWithSmartMatch(filtered, myActiveExchange)
    if (onlyMatch) {
      ranked = ranked.filter((r: any) => r.isMatch)
    }

    const total = ranked.length
    const start = (page - 1) * limit
    const paginated = ranked.slice(start, start + limit)

    return NextResponse.json({
      success: true,
      items: paginated,
      total,
      page,
      limit,
      hasMore: start + limit < total,
      sizeCounts,
      myActiveExchange,
      hasPostedBefore,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải danh sách trao đổi size áo' }, { status: 500 })
  }
}

/**
 * POST /api/cong-dong/trao-doi-size-ao
 * Đăng nguyện vọng đổi áo mới + lưu thông tin liên hệ tách biệt + tạo thông báo Smart Match.
 */
export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: 'Vui lòng đăng nhập để đăng nguyện vọng đổi áo.' }, { status: 401 })
    }

    const rate = checkPostRateLimit(user.id)
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Bạn thao tác quá nhanh. Vui lòng thử lại sau ${rate.retryAfter} giây.` },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfter) } }
      )
    }

    const body = await request.json().catch(() => null)
    const validation = validateShirtExchangeInput(body)
    if (!validation.valid || !validation.data) {
      return NextResponse.json({ error: validation.error }, { status: 400 })
    }

    const { fullName, className, phoneNumber, currentSize, desiredSize, note } = validation.data
    const db: any = getSupabaseAdmin()

    // Giới hạn mỗi tài khoản chỉ có 1 tin đang hoạt động hoặc đã hoàn thành (nếu đã hủy tin trước thì được đăng lại)
    const { count: existingPostCount } = await db
      .from('community_shirt_exchanges')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .in('status', ['active', 'completed'])

    if (existingPostCount && existingPostCount > 0) {
      return NextResponse.json(
        { error: 'Bạn đã có nguyện vọng đang hoạt động hoặc đã hoàn thành trao đổi trên hệ thống.' },
        { status: 409 }
      )
    }

    // Gọi RPC nguyên tử tạo exchange + contact trong cùng transaction
    const { data: rpcRes, error: rpcErr } = await db.rpc('create_shirt_exchange_with_contact', {
      p_current_size: currentSize,
      p_desired_size: desiredSize,
      p_note: note,
      p_full_name: fullName,
      p_class_name: className,
      p_phone_number: phoneNumber,
      p_caller_id: user.id,
    })

    if (rpcErr || !rpcRes?.success) {
      const msg = rpcRes?.error || rpcErr?.message || 'Không thể đăng nguyện vọng đổi áo.'
      const status =
        msg.includes('đang hoạt động') || msg.includes('một lần duy nhất') || msg.includes('hoàn thành') ? 409 : 400
      return NextResponse.json({ error: msg }, { status })
    }

    const newExchangeId = rpcRes.id

    // Tìm các nguyện vọng phù hợp ngược chiều để tạo thông báo nội bộ (chống trùng lặp bằng dedupe_key)
    const { data: oppositeRows } = await db
      .from('community_shirt_exchanges')
      .select('id, user_id, current_size, desired_size, status, is_hidden')
      .eq('status', 'active')
      .eq('is_hidden', false)
      .eq('current_size', desiredSize)
      .eq('desired_size', currentSize)
      .neq('user_id', user.id)

    const newExchangeStub = {
      id: newExchangeId,
      user_id: user.id,
      current_size: currentSize,
      desired_size: desiredSize,
      status: 'active',
      is_hidden: false,
    }

    const notificationsToInsert: any[] = []
    for (const partner of oppositeRows || []) {
      if (!isPerfectShirtMatch(newExchangeStub, partner)) continue
      const dedupeKey = buildMatchDedupeKey(newExchangeId, partner.id)
      notificationsToInsert.push(
        {
          user_id: partner.user_id,
          module_key: 'shirt-exchange',
          type: 'smart_match',
          title: 'Có người phù hợp đổi áo với bạn!',
          message: `Có sinh viên đang có áo size ${currentSize} và muốn đổi sang size ${desiredSize} — khớp hoàn toàn với nguyện vọng của bạn.`,
          exchange_id: partner.id,
          matched_exchange_id: newExchangeId,
          dedupe_key: dedupeKey,
        },
        {
          user_id: user.id,
          module_key: 'shirt-exchange',
          type: 'smart_match',
          title: 'Tìm thấy cặp đổi áo phù hợp!',
          message: `Đã có sinh viên đang có áo size ${partner.current_size} và muốn đổi sang size ${partner.desired_size} phù hợp với bạn.`,
          exchange_id: newExchangeId,
          matched_exchange_id: partner.id,
          dedupe_key: dedupeKey,
        }
      )
    }

    if (notificationsToInsert.length > 0) {
      await db
        .from('community_notifications')
        .upsert(notificationsToInsert, { onConflict: 'user_id,dedupe_key', ignoreDuplicates: true })
    }

    return NextResponse.json({
      success: true,
      id: newExchangeId,
      matchedCount: (oppositeRows || []).length,
      message: 'Đăng nguyện vọng đổi áo thành công!',
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi máy chủ khi đăng nguyện vọng' }, { status: 500 })
  }
}
