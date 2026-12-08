import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabaseAdmin'
import { deleteDriveFilesBatch } from '@/lib/senChatDriveService'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })
    }

    const body = await request.json().catch(() => null)
    const messageId = body?.messageId

    if (!messageId) {
      return NextResponse.json({ error: 'Thiếu messageId' }, { status: 400 })
    }

    const supabaseAdmin = getSupabaseAdmin()
    const { data, error } = await supabaseAdmin.rpc('recall_chat_message', {
      p_message_id: messageId,
      p_caller_id: user.id,
    })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (!data?.success) {
      return NextResponse.json(
        { error: data?.error || 'Không có quyền thu hồi tin nhắn này.', success: false },
        { status: 403 }
      )
    }

    // Dọn dẹp soft-delete metadata và file đính kèm gắn với tin nhắn đã thu hồi
    const { data: msgAttachments } = await supabaseAdmin
      .from('chat_attachments')
      .select('id, drive_file_id, storage_path')
      .eq('message_id', messageId)
      .eq('is_deleted', false)

    if (Array.isArray(msgAttachments) && msgAttachments.length > 0) {
      await supabaseAdmin
        .from('chat_attachments')
        .update({ is_deleted: true, deleted_at: new Date().toISOString() })
        .in('id', msgAttachments.map((a: { id: string }) => a.id))
    }

    const combinedIds = new Set<string>(
      Array.isArray(data?.drive_file_ids) ? data.drive_file_ids.filter(Boolean) : []
    )
    for (const att of msgAttachments || []) {
      if (att.drive_file_id) combinedIds.add(att.drive_file_id)
      if (att.storage_path) combinedIds.add(`supabase:${att.storage_path}`)
    }

    // ĐẶC TẢ P4: Khi tin nhắn bị thu hồi, xóa luôn file tương ứng trên Google Drive / Storage
    if (combinedIds.size > 0) {
      const allIds = Array.from(combinedIds)
      const driveIdsToDelete = allIds.filter((id: string) => id && !id.startsWith('supabase:'))
      if (driveIdsToDelete.length > 0) {
        deleteDriveFilesBatch(driveIdsToDelete).catch((delErr) => {
          console.error('[SEN_CHAT_RECALL] Lỗi khi dọn dẹp file Drive thu hồi:', delErr)
        })
      }

      // Xóa tệp trên Supabase Storage nếu có
      const supabasePaths = allIds
        .filter((id: string) => id && id.startsWith('supabase:'))
        .map((id: string) => id.replace(/^supabase:/, ''))
      if (supabasePaths.length > 0) {
        supabaseAdmin.storage.from('sen-chat-attachments').remove(supabasePaths).catch(() => {})
        supabaseAdmin.storage.from('chat_attachments').remove(supabasePaths).catch(() => {})
      }
    }

    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi thu hồi tin nhắn' }, { status: 500 })
  }
}
