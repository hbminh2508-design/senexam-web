import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { logDhqghnAudit, requireDhqghnRole } from '@/lib/dhqghnAuth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'super_admin')
    if (!actor) return NextResponse.json({ error: 'Chỉ Super Admin mới có quyền xem cấu hình' }, { status: 403 })

    const db: any = getSupabaseAdmin()
    const { data, error } = await db.from('vnu_settings').select('*')
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, settings: data || [] })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải cấu hình' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'super_admin')
    if (!actor) return NextResponse.json({ error: 'Chỉ Super Admin mới có quyền cập nhật cấu hình' }, { status: 403 })

    const body = await request.json().catch(() => null)
    const { key, valueJson } = body || {}
    if (!key) return NextResponse.json({ error: 'Thiếu key cấu hình' }, { status: 400 })

    const db: any = getSupabaseAdmin()
    const { data, error } = await db
      .from('vnu_settings')
      .upsert(
        {
          key: String(key).trim(),
          value_json: valueJson ?? {},
          updated_by: actor.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      )
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'update', 'setting', key, valueJson ?? {})
    return NextResponse.json({ success: true, setting: data })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi cập nhật cấu hình' }, { status: 500 })
  }
}
