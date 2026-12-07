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
    const db: any = getSupabaseAdmin()

    let query = db
      .from('vnu_user_highlights')
      .select('*')
      .eq('user_id', actor.id)
      .order('created_at', { ascending: true })
    if (articleId) query = query.eq('article_id', articleId)

    const { data, error } = await query
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, highlights: data || [] })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải highlight' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const actor = await getDhqghnActor(request)
    if (!actor) return NextResponse.json({ error: 'Vui lòng đăng nhập để lưu highlight' }, { status: 401 })

    const body = await request.json().catch(() => null)
    const {
      articleId,
      selectedText,
      prefixContext = '',
      suffixContext = '',
      color = 'yellow',
      note = '',
    } = body || {}

    const trimmed = String(selectedText || '').trim()
    if (!articleId || !trimmed) {
      return NextResponse.json({ error: 'Thiếu đoạn văn bản cần highlight' }, { status: 400 })
    }
    const safeColor = ['yellow', 'blue', 'green', 'pink'].includes(color) ? color : 'yellow'

    const db: any = getSupabaseAdmin()
    const { data, error } = await db
      .from('vnu_user_highlights')
      .insert({
        user_id: actor.id,
        article_id: articleId,
        selected_text: trimmed.slice(0, 1000),
        prefix_context: String(prefixContext || '').slice(0, 120),
        suffix_context: String(suffixContext || '').slice(0, 120),
        color: safeColor,
        note: String(note || '').slice(0, 1000),
      })
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, highlight: data })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi lưu highlight' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const actor = await getDhqghnActor(request)
    if (!actor) return NextResponse.json({ error: 'Vui lòng đăng nhập' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id') || ''
    if (!id) return NextResponse.json({ error: 'Thiếu id highlight' }, { status: 400 })

    const db: any = getSupabaseAdmin()
    const { error } = await db
      .from('vnu_user_highlights')
      .delete()
      .eq('id', id)
      .eq('user_id', actor.id)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi xóa highlight' }, { status: 500 })
  }
}
