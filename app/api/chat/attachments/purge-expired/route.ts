import crypto from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabaseAdmin'
import { deleteDriveFilesBatch } from '@/lib/senChatDriveService'

export const dynamic = 'force-dynamic'

function verifyBearerSecret(authHeader: string | null): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false
  const token = authHeader.slice(7).trim()
  if (!token) return false
  const candidates = [process.env.CRON_SECRET, process.env.ADMIN_SECRET].filter(
    (s): s is string => typeof s === 'string' && s.length > 0
  )
  for (const expected of candidates) {
    const a = Buffer.from(token)
    const b = Buffer.from(expected)
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true
    }
  }
  return false
}

/**
 * Endpoint dọn dẹp các tệp đính kèm của tin nhắn tự hủy (expired TTL)
 * hoặc tin nhắn đã thu hồi nhưng file Drive chưa xóa hết.
 */
export async function POST(request: NextRequest) {
  try {
    const supabaseAdmin = getSupabaseAdmin()
    const isCronOrAdminSecret = verifyBearerSecret(request.headers.get('authorization'))

    if (!isCronOrAdminSecret) {
      const user = await getUserFromRequest(request)
      if (!user) {
        return NextResponse.json({ error: 'Chưa xác thực người dùng' }, { status: 401 })
      }
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle()

      if (profile?.role !== 'admin') {
        return NextResponse.json({ error: 'Chỉ quản trị viên hoặc hệ thống mới có quyền dọn dẹp tệp hết hạn' }, { status: 403 })
      }
    }

    // 1. Gọi RPC lấy danh sách file cần dọn dẹp và đánh dấu đã xóa
    const { data, error } = await supabaseAdmin.rpc('get_and_mark_expired_chat_attachments', {
      p_limit: 50,
    })

    if (error) {
      console.error('[SEN_CHAT_PURGE] Lỗi RPC dọn dẹp:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const expiredList = Array.isArray(data) ? data : (data?.expired_attachments || [])
    if (expiredList.length === 0) {
      return NextResponse.json({ success: true, purgedCount: 0 })
    }

    // 2. Lọc các file trên Google Drive để xóa vĩnh viễn
    const driveIds = expiredList
      .filter((item: any) => item.drive_file_id && !item.drive_file_id.startsWith('supabase:'))
      .map((item: any) => item.drive_file_id)

    let driveDeleted = 0
    if (driveIds.length > 0) {
      const res = await deleteDriveFilesBatch(driveIds)
      driveDeleted = res.deleted
    }

    // 3. Lọc các file trên Supabase Storage để xóa
    const supabasePaths = expiredList
      .filter((item: any) => item.storage_path)
      .map((item: any) => item.storage_path)

    if (supabasePaths.length > 0) {
      await supabaseAdmin.storage.from('sen-chat-attachments').remove(supabasePaths).catch(() => {})
      await supabaseAdmin.storage.from('chat_attachments').remove(supabasePaths).catch(() => {})
    }

    return NextResponse.json({
      success: true,
      purgedCount: expiredList.length,
      driveDeleted,
    })
  } catch (err: any) {
    console.error('[SEN_CHAT_PURGE] Lỗi ngoại lệ:', err)
    return NextResponse.json({ error: err?.message || 'Lỗi dọn dẹp tệp hết hạn' }, { status: 500 })
  }
}
