import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabaseAdmin'
import { hasMinRole, type VnuRole } from '@/lib/dhqghnUtils'

export interface DhqghnActor {
  id: string
  email: string
  fullName: string
  avatarUrl: string
  role: VnuRole
}

/**
 * Resolves the authenticated user and effective ĐHQGHN Dashboard role on the server.
 * Integrates existing SenExam profiles.role ('admin' -> 'super_admin', 'collab' -> 'admin')
 * with dedicated vnu_user_roles table.
 */
export async function getDhqghnActor(request: Request): Promise<DhqghnActor | null> {
  const user = await getUserFromRequest(request)
  if (!user) return null

  const db: any = getSupabaseAdmin()

  const [{ data: profile }, { data: vnuRoleRow }] = await Promise.all([
    db.from('profiles').select('id, full_name, avatar_url, role').eq('id', user.id).maybeSingle(),
    db.from('vnu_user_roles').select('role').eq('user_id', user.id).maybeSingle(),
  ])

  let effectiveRole: VnuRole = 'student'
  const profileRole = String(profile?.role || '').toLowerCase().trim()
  const vnuRole = String(vnuRoleRow?.role || '').toLowerCase().trim()

  if (profileRole === 'admin') {
    effectiveRole = 'super_admin'
  } else if (profileRole === 'collab') {
    effectiveRole = 'admin'
  } else if (['student', 'editor', 'admin', 'super_admin'].includes(vnuRole)) {
    effectiveRole = vnuRole as VnuRole
  }

  return {
    id: user.id,
    email: user.email || '',
    fullName: profile?.full_name || user.email?.split('@')[0] || 'Sinh viên ĐHQGHN',
    avatarUrl: profile?.avatar_url || '',
    role: effectiveRole,
  }
}

export async function requireDhqghnRole(
  request: Request,
  minRole: VnuRole = 'editor'
): Promise<DhqghnActor | null> {
  const actor = await getDhqghnActor(request)
  if (!actor) return null
  if (!hasMinRole(actor.role, minRole)) return null
  return actor
}

export async function logDhqghnAudit(
  actor: DhqghnActor,
  action: string,
  entityType: string,
  entityId: string = '',
  details: Record<string, any> = {}
) {
  try {
    const db: any = getSupabaseAdmin()
    await db.from('vnu_audit_logs').insert({
      actor_id: actor.id,
      actor_email: actor.email,
      actor_role: actor.role,
      action,
      entity_type: entityType,
      entity_id: String(entityId || ''),
      details_json: details,
    })
  } catch (err) {
    console.warn('DhqghnAudit log failed:', err)
  }
}
