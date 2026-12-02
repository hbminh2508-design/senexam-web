import { NextResponse } from 'next/server'
import { getSupabaseAdmin, getUserFromRequest, requireAdmin } from '@/lib/supabaseAdmin'
import { getCommunityModuleByKey, isCommunityAdminEmail } from '@/lib/communityRegistry'
import { isValidShirtSize } from '@/lib/shirtExchange'

export const dynamic = 'force-dynamic'

async function requireCommunityAdmin(request: Request) {
  const globalAdmin = await requireAdmin(request)
  if (globalAdmin) return globalAdmin

  const user = await getUserFromRequest(request)
  if (!user) return null

  if (isCommunityAdminEmail(user.email)) {
    return user
  }
  return null
}

/**
 * GET /api/cong-dong/admin
 * Chỉ tài khoản có quyền admin/collab hoặc admin cộng đồng mới được truy cập (xác thực tại backend).
 */
export async function GET(request: Request) {
  try {
    const admin = await requireCommunityAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Không có quyền quản trị cộng đồng' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const moduleKey = searchParams.get('moduleKey') || 'shirt-exchange'
    const sizeFilter = searchParams.get('size')?.trim().toUpperCase() || ''
    const statusFilter = searchParams.get('status') || ''
    const visibilityFilter = searchParams.get('visibility') || '' // 'hidden' | 'visible' | ''
    const q = (searchParams.get('q') || '').trim().toLowerCase()

    const mod = getCommunityModuleByKey(moduleKey)
    if (!mod) {
      return NextResponse.json({ error: 'Module không tồn tại trong hệ thống' }, { status: 404 })
    }

    const db: any = getSupabaseAdmin()

    if (moduleKey === 'shirt-exchange') {
      let query = db
        .from('community_shirt_exchanges')
        .select('id, user_id, current_size, desired_size, note, status, is_hidden, created_at, updated_at, completed_at')
        .order('created_at', { ascending: false })

      if (statusFilter && ['active', 'completed', 'cancelled'].includes(statusFilter)) {
        query = query.eq('status', statusFilter)
      }
      if (visibilityFilter === 'hidden') {
        query = query.eq('is_hidden', true)
      } else if (visibilityFilter === 'visible') {
        query = query.eq('is_hidden', false)
      }

      const { data: rows, error } = await query
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      let items = rows || []
      if (isValidShirtSize(sizeFilter)) {
        items = items.filter((r: any) => r.current_size === sizeFilter || r.desired_size === sizeFilter)
      }
      if (q) {
        items = items.filter(
          (r: any) =>
            String(r.id).toLowerCase().includes(q) ||
            String(r.note || '').toLowerCase().includes(q) ||
            String(r.current_size).toLowerCase().includes(q) ||
            String(r.desired_size).toLowerCase().includes(q)
        )
      }

      const { data: logs } = await db
        .from('community_moderation_logs')
        .select('*')
        .eq('module_key', moduleKey)
        .order('created_at', { ascending: false })
        .limit(50)

      return NextResponse.json({
        success: true,
        module: mod,
        totalCount: (rows || []).length,
        items,
        logs: logs || [],
      })
    }

    return NextResponse.json({ success: true, module: mod, totalCount: 0, items: [], logs: [] })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi máy chủ quản trị' }, { status: 500 })
  }
}

/**
 * POST /api/cong-dong/admin
 * Chỉ cho phép ẨN (hide) hoặc HIỆN LẠI (unhide) bài đăng kèm lý do kiểm duyệt.
 * Tuyệt đối KHÔNG cho phép tạo bài thay, sửa nội dung/liên hệ, xóa vĩnh viễn hay xác nhận hoàn thành thay người dùng.
 */
export async function POST(request: Request) {
  try {
    const admin = await requireCommunityAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Không có quyền quản trị cộng đồng' }, { status: 403 })
    }

    const body = await request.json().catch(() => null)
    const { moduleKey = 'shirt-exchange', postId, action, reason = '' } = body || {}

    if (!postId || !['hide', 'unhide'].includes(action)) {
      return NextResponse.json(
        { error: 'Chỉ hỗ trợ thao tác ẩn (hide) hoặc hiện lại (unhide) bài đăng.' },
        { status: 400 }
      )
    }

    const db: any = getSupabaseAdmin()

    if (moduleKey !== 'shirt-exchange') {
      return NextResponse.json({ error: 'Module không hợp lệ' }, { status: 400 })
    }

    const { data: post } = await db
      .from('community_shirt_exchanges')
      .select('id, status, is_hidden')
      .eq('id', postId)
      .maybeSingle()

    if (!post) {
      return NextResponse.json({ error: 'Không tìm thấy bài đăng' }, { status: 404 })
    }

    const nextHidden = action === 'hide'
    const { error: updErr } = await db
      .from('community_shirt_exchanges')
      .update({ is_hidden: nextHidden })
      .eq('id', postId)

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 })
    }

    await db.from('community_moderation_logs').insert({
      module_key: moduleKey,
      post_id: postId,
      admin_id: admin.id === 'system_admin' ? post.id : admin.id,
      action,
      reason: String(reason || '').trim().slice(0, 300),
    })

    return NextResponse.json({
      success: true,
      postId,
      is_hidden: nextHidden,
      status: post.status,
      message: nextHidden ? 'Đã ẩn bài đăng khỏi danh sách công khai.' : 'Đã hiện lại bài đăng.',
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi kiểm duyệt' }, { status: 500 })
  }
}
