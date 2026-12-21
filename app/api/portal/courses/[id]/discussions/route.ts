import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { requirePortalAccess } from '@/lib/portalAuth'

export const dynamic = 'force-dynamic'

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await requirePortalAccess(request)
  if (!actor) {
    return NextResponse.json({ error: 'Không có quyền truy cập VNU Portal.' }, { status: 403 })
  }

  const { id } = await context.params
  const courseId = String(id || '').trim()
  if (courseId.startsWith('vnu-') || courseId.startsWith('fepn-')) {
    return NextResponse.json({ threads: [], dataSource: 'legacy_fallback' })
  }

  const db: any = getSupabaseAdmin()
  const { data, error } = await db
    .from('portal_discussions')
    .select('id, course_id, parent_id, author_id, title, body, is_pinned, created_at, updated_at, profiles(full_name, avatar_url)')
    .eq('course_id', courseId)
    .is('deleted_at', null)
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ threads: [], error: error.message })
  }

  return NextResponse.json({
    threads: (data || []).map((row: any) => ({
      ...row,
      authorName: row.profiles?.full_name || 'Sinh viên ĐHQGHN',
      authorAvatar: row.profiles?.avatar_url || '',
    })),
  })
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await requirePortalAccess(request)
  if (!actor) {
    return NextResponse.json({ error: 'Không có quyền truy cập VNU Portal.' }, { status: 403 })
  }

  const { id } = await context.params
  const courseId = String(id || '').trim()
  if (courseId.startsWith('vnu-') || courseId.startsWith('fepn-')) {
    return NextResponse.json(
      { error: 'Thảo luận sẽ hoạt động sau khi migration VNU Portal được áp dụng.' },
      { status: 409 }
    )
  }

  let body: any = {}
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400 })
  }

  const text = String(body.body || '').trim()
  const title = String(body.title || '').trim()
  const parentId = body.parentId ? String(body.parentId) : null

  if (!text) {
    return NextResponse.json({ error: 'Nội dung thảo luận không được để trống.' }, { status: 400 })
  }
  if (!parentId && !title) {
    return NextResponse.json({ error: 'Vui lòng nhập tiêu đề chủ đề.' }, { status: 400 })
  }

  const db: any = getSupabaseAdmin()
  const { data, error } = await db
    .from('portal_discussions')
    .insert({
      course_id: courseId,
      parent_id: parentId,
      author_id: actor.id,
      title: parentId ? '' : title.slice(0, 200),
      body: text.slice(0, 5000),
    })
    .select()
    .maybeSingle()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ thread: data }, { status: 201 })
}
