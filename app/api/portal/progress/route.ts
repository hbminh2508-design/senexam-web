import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { requirePortalAccess } from '@/lib/portalAuth'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const actor = await requirePortalAccess(request)
  if (!actor) {
    return NextResponse.json({ error: 'Không có quyền truy cập VNU Portal.' }, { status: 403 })
  }

  let body: any = {}
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400 })
  }

  const courseId = String(body.courseId || '').trim()
  const itemId = String(body.itemId || '').trim()
  const isCompleted = Boolean(body.isCompleted)

  if (!courseId || !itemId) {
    return NextResponse.json({ error: 'Thiếu mã môn học hoặc học liệu.' }, { status: 400 })
  }

  if (courseId.startsWith('vnu-') || courseId.startsWith('fepn-')) {
    return NextResponse.json({
      ok: true,
      persisted: false,
      message: 'Trạng thái đã lưu cục bộ. Sau khi chạy migration 028 sẽ đồng bộ vĩnh viễn.',
    })
  }

  const db: any = getSupabaseAdmin()
  const { error } = await db
    .from('portal_progress')
    .upsert(
      {
        user_id: actor.id,
        course_id: courseId,
        item_id: itemId,
        is_completed: isCompleted,
        completed_at: isCompleted ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,item_id' }
    )

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true, persisted: true })
}
