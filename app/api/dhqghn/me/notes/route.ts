import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getDhqghnActor } from '@/lib/dhqghnAuth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const actor = await getDhqghnActor(request)
    if (!actor) return NextResponse.json({ error: 'Vui lòng đăng nhập' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const articleId = searchParams.get('articleId') || ''
    if (!articleId) return NextResponse.json({ error: 'Thiếu articleId' }, { status: 400 })

    const db: any = getSupabaseAdmin()
    const { data, error } = await db
      .from('vnu_user_notes')
      .select('*')
      .eq('user_id', actor.id)
      .eq('article_id', articleId)
      .maybeSingle()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, note: data || { article_id: articleId, content: '' } })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải ghi chú' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const actor = await getDhqghnActor(request)
    if (!actor) return NextResponse.json({ error: 'Vui lòng đăng nhập để lưu ghi chú' }, { status: 401 })

    const body = await request.json().catch(() => null)
    const { articleId, content = '' } = body || {}
    if (!articleId) return NextResponse.json({ error: 'Thiếu articleId' }, { status: 400 })

    const db: any = getSupabaseAdmin()
    const { data, error } = await db
      .from('vnu_user_notes')
      .upsert(
        {
          user_id: actor.id,
          article_id: articleId,
          content: String(content || '').slice(0, 20000),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,article_id' }
      )
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, note: data })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi lưu ghi chú' }, { status: 500 })
  }
}
