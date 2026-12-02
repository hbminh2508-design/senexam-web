import { NextResponse } from 'next/server'
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabaseAdmin'
import { isPerfectShirtMatch } from '@/lib/shirtExchange'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })
    }

    const db: any = getSupabaseAdmin()

    const { data: myExchanges, error } = await db
      .from('community_shirt_exchanges')
      .select('id, user_id, current_size, desired_size, note, status, is_hidden, created_at, updated_at, completed_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const activeExchange = (myExchanges || []).find((e: any) => e.status === 'active') || null
    const history = (myExchanges || []).filter((e: any) => e.status !== 'active')

    let myContact: any = null
    let matches: any[] = []

    if (activeExchange) {
      const { data: contactRow } = await db
        .from('community_exchange_contacts')
        .select('full_name, class_name, phone_number')
        .eq('exchange_id', activeExchange.id)
        .maybeSingle()
      myContact = contactRow || null

      if (!activeExchange.is_hidden) {
        const { data: candidates } = await db
          .from('community_shirt_exchanges')
          .select('id, user_id, current_size, desired_size, note, status, is_hidden, created_at, updated_at, completed_at')
          .eq('status', 'active')
          .eq('is_hidden', false)
          .eq('current_size', activeExchange.desired_size)
          .eq('desired_size', activeExchange.current_size)
          .neq('user_id', user.id)
          .order('created_at', { ascending: false })

        matches = (candidates || [])
          .filter((c: any) => isPerfectShirtMatch(activeExchange, c))
          .map((c: any) => ({ ...c, isMatch: true }))
      }
    }

    const { data: notifications } = await db
      .from('community_notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20)

    return NextResponse.json({
      success: true,
      activeExchange,
      myContact,
      matches,
      history,
      notifications: notifications || [],
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải nguyện vọng cá nhân' }, { status: 500 })
  }
}
