import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getDhqghnActor } from '@/lib/dhqghnAuth'

export const dynamic = 'force-dynamic'

const DEFAULT_PREFS = {
  show_sources: false,
  show_editorial_highlights: true,
  show_personal_highlights: true,
  show_examples: true,
  show_trap_notes: true,
  show_inline_quizzes: true,
  focus_mode: false,
}

export async function GET(request: Request) {
  try {
    const actor = await getDhqghnActor(request)
    if (!actor) {
      return NextResponse.json({ success: true, authenticated: false, preferences: DEFAULT_PREFS })
    }

    const db: any = getSupabaseAdmin()
    const { data } = await db
      .from('vnu_user_preferences')
      .select('*')
      .eq('user_id', actor.id)
      .maybeSingle()

    return NextResponse.json({
      success: true,
      authenticated: true,
      preferences: data ? { ...DEFAULT_PREFS, ...data } : DEFAULT_PREFS,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải tùy chọn hiển thị' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const actor = await getDhqghnActor(request)
    if (!actor) {
      return NextResponse.json({ error: 'Cần đăng nhập để đồng bộ tùy chọn tài khoản' }, { status: 401 })
    }

    const body = await request.json().catch(() => ({}))
    const payload = {
      user_id: actor.id,
      show_sources: body.show_sources !== undefined ? Boolean(body.show_sources) : DEFAULT_PREFS.show_sources,
      show_editorial_highlights:
        body.show_editorial_highlights !== undefined
          ? Boolean(body.show_editorial_highlights)
          : DEFAULT_PREFS.show_editorial_highlights,
      show_personal_highlights:
        body.show_personal_highlights !== undefined
          ? Boolean(body.show_personal_highlights)
          : DEFAULT_PREFS.show_personal_highlights,
      show_examples: body.show_examples !== undefined ? Boolean(body.show_examples) : DEFAULT_PREFS.show_examples,
      show_trap_notes: body.show_trap_notes !== undefined ? Boolean(body.show_trap_notes) : DEFAULT_PREFS.show_trap_notes,
      show_inline_quizzes:
        body.show_inline_quizzes !== undefined ? Boolean(body.show_inline_quizzes) : DEFAULT_PREFS.show_inline_quizzes,
      focus_mode: body.focus_mode !== undefined ? Boolean(body.focus_mode) : DEFAULT_PREFS.focus_mode,
      updated_at: new Date().toISOString(),
    }

    const db: any = getSupabaseAdmin()
    const { data, error } = await db
      .from('vnu_user_preferences')
      .upsert(payload, { onConflict: 'user_id' })
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ success: true, preferences: data })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi lưu tùy chọn hiển thị' }, { status: 500 })
  }
}
