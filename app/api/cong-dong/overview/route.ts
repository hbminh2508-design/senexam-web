import { NextResponse } from 'next/server'
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabaseAdmin'
import { getEnabledCommunityModules, isCommunityAdminEmail } from '@/lib/communityRegistry'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const db: any = getSupabaseAdmin()
    const user = await getUserFromRequest(request)

    const { count: activeShirtCount } = await db
      .from('community_shirt_exchanges')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active')
      .eq('is_hidden', false)

    const modules = getEnabledCommunityModules().map((mod) => ({
      ...mod,
      activeCount: mod.key === 'shirt-exchange' ? activeShirtCount || 0 : 0,
    }))

    if (!user) {
      return NextResponse.json({
        success: true,
        modules,
        account: null,
      })
    }

    const { data: profile } = await db
      .from('profiles')
      .select('id, full_name, grade, avatar_url, role')
      .eq('id', user.id)
      .maybeSingle()

    const { data: myExchanges } = await db
      .from('community_shirt_exchanges')
      .select('id, full_name, class_name, current_size, desired_size, status, is_hidden, created_at, completed_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    const activeWish = (myExchanges || []).find((e: any) => e.status === 'active') || null
    const completedCount = (myExchanges || []).filter((e: any) => e.status === 'completed').length

    const { count: unreadNotifications } = await db
      .from('community_notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false)

    const isAdmin =
      profile?.role === 'admin' ||
      profile?.role === 'collab' ||
      isCommunityAdminEmail(user.email)
    const fallbackFullName =
      profile?.full_name ||
      myExchanges?.[0]?.full_name ||
      (user as any)?.user_metadata?.full_name ||
      'Sinh viên FEP&N'
    const fallbackClassName =
      myExchanges?.[0]?.class_name ||
      (user as any)?.user_metadata?.class_name ||
      profile?.grade ||
      ''

    return NextResponse.json({
      success: true,
      modules,
      account: {
        id: user.id,
        fullName: fallbackFullName,
        className: fallbackClassName,
        avatarUrl: profile?.avatar_url || '',
        isAdmin,
        activeWish,
        activeCount: activeWish ? 1 : 0,
        completedCount,
        unreadNotifications: unreadNotifications || 0,
      },
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải trang cộng đồng' }, { status: 500 })
  }
}
