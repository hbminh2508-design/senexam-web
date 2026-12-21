import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabaseAdmin'
import { hasPortalMinRole, isVerifiedVnuUser, type PortalAdminRole } from '@/lib/portalUtils'

export interface PortalActor {
  id: string
  email: string
  fullName: string
  avatarUrl: string
  profileRole: string
  portalRole: PortalAdminRole
  isAllowed: boolean
  isAdmin: boolean
}

/**
 * Resolves the authenticated SenExam user and enforces strict VNU Portal access:
 * - Exact `@vnu.edu.vn` email with confirmed email verification, OR
 * - Explicit admin/collab/portal_admin_roles grant.
 * Note: A `@vnu.edu.vn` email NEVER grants admin permissions by itself.
 */
export async function getPortalActor(request: Request): Promise<PortalActor | null> {
  const user = await getUserFromRequest(request)
  if (!user) return null

  const db: any = getSupabaseAdmin()

  let profile: any = null
  let portalRoleRow: any = null

  try {
    const [pRes, rRes] = await Promise.all([
      db.from('profiles').select('id, full_name, avatar_url, role').eq('id', user.id).maybeSingle(),
      db.from('portal_admin_roles').select('role').eq('user_id', user.id).maybeSingle(),
    ])
    profile = pRes?.data || null
    portalRoleRow = rRes?.data || null
  } catch {
    const { data } = await db
      .from('profiles')
      .select('id, full_name, avatar_url, role')
      .eq('id', user.id)
      .maybeSingle()
    profile = data || null
  }

  const profileRole = String(profile?.role || '').toLowerCase().trim()
  const assignedPortalRole = String(portalRoleRow?.role || '').toLowerCase().trim()

  let portalRole: PortalAdminRole = 'student'
  if (profileRole === 'admin' || profileRole === 'super_admin') {
    portalRole = 'super_admin'
  } else if (profileRole === 'collab') {
    portalRole = 'admin'
  } else if (['student', 'editor', 'admin', 'super_admin'].includes(assignedPortalRole)) {
    portalRole = assignedPortalRole as PortalAdminRole
  }

  const isAllowed = isVerifiedVnuUser(user, profileRole, portalRole)
  const isAdmin = hasPortalMinRole(portalRole, 'editor')

  return {
    id: user.id,
    email: user.email || '',
    fullName: profile?.full_name || user.email?.split('@')[0] || 'Sinh viên ĐHQGHN',
    avatarUrl: profile?.avatar_url || '',
    profileRole,
    portalRole,
    isAllowed,
    isAdmin,
  }
}

export async function requirePortalAccess(request: Request): Promise<PortalActor | null> {
  const actor = await getPortalActor(request)
  if (!actor || !actor.isAllowed) return null
  return actor
}

export async function requirePortalAdmin(
  request: Request,
  minRole: PortalAdminRole = 'editor'
): Promise<PortalActor | null> {
  const actor = await getPortalActor(request)
  if (!actor || !hasPortalMinRole(actor.portalRole, minRole)) return null
  return actor
}

export async function logPortalAudit(
  actor: PortalActor,
  action: string,
  entityType: string,
  entityId = '',
  details: Record<string, any> = {}
) {
  try {
    const db: any = getSupabaseAdmin()
    await db.from('portal_migration_logs').insert({
      actor_id: actor.id,
      actor_email: actor.email,
      action,
      source_type: entityType,
      source_id: String(entityId || ''),
      status: 'completed',
      details,
    })
  } catch {
    // Non-blocking when migration 028 has not been applied yet
  }
}
