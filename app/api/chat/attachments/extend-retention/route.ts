import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabaseAdmin'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })
    }

    const body = await request.json().catch(() => null)
    const { attachmentId, days = 30, permanent = false } = body || {}

    if (
      typeof attachmentId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(attachmentId)
    ) {
      return NextResponse.json({ error: 'attachmentId không hợp lệ' }, { status: 400 })
    }

    const parsedDays = Number(days)
    if (!Number.isFinite(parsedDays) || parsedDays < 1 || parsedDays > 365) {
      return NextResponse.json({ error: 'Số ngày gia hạn phải từ 1 đến 365' }, { status: 400 })
    }
    const safeDays = Math.trunc(parsedDays)

    const supabaseAdmin = getSupabaseAdmin()

    // Kiểm tra quyền gia hạn theo ngữ cảnh cuộc trò chuyện / người tải lên
    const { data: attRow, error: attErr } = await supabaseAdmin
      .from('chat_attachments')
      .select('id, uploaded_by, conversation_id')
      .eq('id', attachmentId)
      .maybeSingle()

    if (attErr) {
      return NextResponse.json({ error: 'Không thể kiểm tra tệp đính kèm' }, { status: 503 })
    }
    if (!attRow) {
      return NextResponse.json({ error: 'Không tìm thấy tệp đính kèm' }, { status: 404 })
    }

    if (attRow.conversation_id) {
      const { data: conv } = await supabaseAdmin
        .from('chat_conversations')
        .select('type')
        .eq('id', attRow.conversation_id)
        .maybeSingle()
      const { data: member } = await supabaseAdmin
        .from('chat_members')
        .select('role')
        .eq('conversation_id', attRow.conversation_id)
        .eq('user_id', user.id)
        .maybeSingle()

      if (conv?.type === 'group') {
        if (!member || !['owner', 'admin'].includes(member.role)) {
          return NextResponse.json(
            { error: 'Chỉ Trưởng nhóm hoặc Quản trị viên mới có quyền gia hạn tệp trong nhóm.' },
            { status: 403 }
          )
        }
      } else if (!member && attRow.uploaded_by !== user.id) {
        return NextResponse.json({ error: 'Không có quyền gia hạn tệp này.' }, { status: 403 })
      }
    } else if (attRow.uploaded_by !== user.id) {
      return NextResponse.json({ error: 'Không có quyền gia hạn tệp này.' }, { status: 403 })
    }

    // Gọi RPC gia hạn lưu trữ tệp (chỉ Trưởng nhóm / Quản trị viên đối với nhóm, hoặc người tải lên)
    const { data, error } = await supabaseAdmin.rpc('extend_attachment_retention', {
      p_attachment_id: attachmentId,
      p_days: safeDays,
      p_permanent: Boolean(permanent),
      p_caller_id: user.id,
    })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!data?.success) {
      return NextResponse.json({ error: data?.error || 'Không thể gia hạn tệp' }, { status: 403 })
    }

    return NextResponse.json(data)
  } catch (err: any) {
    console.error('[SEN_CHAT_EXTEND_RETENTION] Lỗi xử lý:', err)
    return NextResponse.json({ error: err?.message || 'Lỗi máy chủ' }, { status: 500 })
  }
}
