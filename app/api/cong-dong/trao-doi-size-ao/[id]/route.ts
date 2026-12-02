import { NextResponse } from 'next/server'
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabaseAdmin'
import { validateShirtExchangeInput } from '@/lib/shirtExchange'

export const dynamic = 'force-dynamic'

export async function PATCH(
  request: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })
    }

    const { id } = await props.params
    if (!id) {
      return NextResponse.json({ error: 'Thiếu ID nguyện vọng' }, { status: 400 })
    }

    const body = await request.json().catch(() => null)
    const action = body?.action

    const db: any = getSupabaseAdmin()
    const { data: existing, error: fetchErr } = await db
      .from('community_shirt_exchanges')
      .select('*')
      .eq('id', id)
      .maybeSingle()

    if (fetchErr || !existing) {
      return NextResponse.json({ error: 'Không tìm thấy nguyện vọng' }, { status: 404 })
    }

    // Chỉ chủ bài đăng mới được sửa / hủy / xác nhận hoàn thành (Admin cũng KHÔNG được làm thay)
    if (existing.user_id !== user.id) {
      return NextResponse.json({ error: 'Bạn không có quyền thao tác trên nguyện vọng này' }, { status: 403 })
    }

    if (action === 'cancel') {
      if (existing.status !== 'active') {
        return NextResponse.json({ error: 'Chỉ có thể hủy nguyện vọng đang hoạt động' }, { status: 400 })
      }
      const { error: updErr } = await db
        .from('community_shirt_exchanges')
        .update({ status: 'cancelled' })
        .eq('id', id)
        .eq('user_id', user.id)

      if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 })
      return NextResponse.json({ success: true, status: 'cancelled' })
    }

    if (action === 'complete') {
      if (existing.status !== 'active') {
        return NextResponse.json({ error: 'Nguyện vọng không còn ở trạng thái đang hoạt động' }, { status: 400 })
      }
      const completedAt = new Date().toISOString()
      const { error: updErr } = await db
        .from('community_shirt_exchanges')
        .update({ status: 'completed', completed_at: completedAt })
        .eq('id', id)
        .eq('user_id', user.id)

      if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 })
      return NextResponse.json({ success: true, status: 'completed', completed_at: completedAt })
    }

    if (action === 'update') {
      if (existing.status !== 'active') {
        return NextResponse.json({ error: 'Chỉ có thể chỉnh sửa nguyện vọng đang hoạt động' }, { status: 400 })
      }
      const validation = validateShirtExchangeInput({ ...body, consentConfirmed: true })
      if (!validation.valid || !validation.data) {
        return NextResponse.json({ error: validation.error }, { status: 400 })
      }

      const { fullName, className, phoneNumber, currentSize, desiredSize, note } = validation.data

      const { error: updExErr } = await db
        .from('community_shirt_exchanges')
        .update({
          current_size: currentSize,
          desired_size: desiredSize,
          note,
        })
        .eq('id', id)
        .eq('user_id', user.id)

      if (updExErr) return NextResponse.json({ error: updExErr.message }, { status: 500 })

      const { error: updContactErr } = await db
        .from('community_exchange_contacts')
        .update({
          full_name: fullName,
          class_name: className,
          phone_number: phoneNumber,
        })
        .eq('exchange_id', id)

      if (updContactErr) return NextResponse.json({ error: updContactErr.message }, { status: 500 })

      return NextResponse.json({ success: true, message: 'Cập nhật nguyện vọng thành công!' })
    }

    return NextResponse.json({ error: 'Hành động không hợp lệ' }, { status: 400 })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi máy chủ' }, { status: 500 })
  }
}
