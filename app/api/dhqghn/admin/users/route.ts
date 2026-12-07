import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { logDhqghnAudit, requireDhqghnRole } from '@/lib/dhqghnAuth'
import { VNU_ROLES } from '@/lib/dhqghnUtils'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'super_admin')
    if (!actor) {
      return NextResponse.json({ error: 'Chỉ Super Admin mới có quyền quản lý phân quyền' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const q = (searchParams.get('q') || '').trim()
    const db: any = getSupabaseAdmin()

    let query = db
      .from('profiles')
      .select('id, full_name, email, avatar_url, role, created_at')
      .order('created_at', { ascending: false })
      .limit(50)

    if (q) {
      query = query.or(`email.ilike.%${q}%,full_name.ilike.%${q}%`)
    }

    const [{ data: profiles }, { data: vnuRoles }] = await Promise.all([
      query,
      db.from('vnu_user_roles').select('*'),
    ])

    const roleMap: Record<string, string> = {}
    for (const r of vnuRoles || []) roleMap[r.user_id] = r.role

    const users = (profiles || []).map((p: any) => ({
      id: p.id,
      fullName: p.full_name || '',
      email: p.email || '',
      avatarUrl: p.avatar_url || '',
      globalRole: p.role || 'student',
      vnuRole:
        p.role === 'admin'
          ? 'super_admin'
          : p.role === 'collab'
          ? 'admin'
          : roleMap[p.id] || 'student',
    }))

    return NextResponse.json({ success: true, users })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải danh sách người dùng' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'super_admin')
    if (!actor) {
      return NextResponse.json({ error: 'Chỉ Super Admin mới có quyền thay đổi phân quyền' }, { status: 403 })
    }

    const body = await request.json().catch(() => null)
    const { userId, role } = body || {}
    if (!userId || !VNU_ROLES.includes(role)) {
      return NextResponse.json({ error: 'Thông tin phân quyền không hợp lệ' }, { status: 400 })
    }

    const db: any = getSupabaseAdmin()
    const { error } = await db.from('vnu_user_roles').upsert(
      {
        user_id: userId,
        role,
        granted_by: actor.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await logDhqghnAudit(actor, 'update_role', 'user', userId, { role })
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi cập nhật quyền' }, { status: 500 })
  }
}
