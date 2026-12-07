import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { requireDhqghnRole } from '@/lib/dhqghnAuth'

export const dynamic = 'force-dynamic'

/**
 * Searches existing SenExam `exams` table returning only metadata (id, title, exam_type, duration).
 */
export async function GET(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })

    const { searchParams } = new URL(request.url)
    const q = (searchParams.get('q') || '').trim()

    const db: any = getSupabaseAdmin()
    let query = db
      .from('exams')
      .select('id, title, exam_type, duration, created_at')
      .order('created_at', { ascending: false })
      .limit(40)

    if (q) {
      query = query.ilike('title', `%${q}%`)
    }

    const { data, error } = await query
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, exams: data || [] })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tìm kiếm đề thi SenExam' }, { status: 500 })
  }
}
