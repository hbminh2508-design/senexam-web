import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { requireDhqghnRole } from '@/lib/dhqghnAuth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) {
      return NextResponse.json({ error: 'Không có quyền truy cập khu vực quản trị' }, { status: 403 })
    }

    const db: any = getSupabaseAdmin()

    const [
      { data: subjects },
      { data: theories },
      { data: questions },
      { data: tests },
      { count: attemptsCount },
      { data: logs },
    ] = await Promise.all([
      db.from('vnu_subjects').select('id, status').is('deleted_at', null),
      db.from('vnu_theory_articles').select('id, status').is('deleted_at', null),
      db.from('vnu_questions').select('id, status').is('deleted_at', null),
      db.from('vnu_tests').select('id, status').is('deleted_at', null),
      db.from('vnu_user_attempts').select('id', { count: 'exact', head: true }),
      db.from('vnu_audit_logs').select('*').order('created_at', { ascending: false }).limit(20),
    ])

    const allContent = [...(theories || []), ...(questions || []), ...(tests || [])]
    const draftCount = allContent.filter((i: any) => i.status === 'draft' || i.status === 'in_review').length
    const publishedCount = allContent.filter((i: any) => i.status === 'published').length

    return NextResponse.json({
      success: true,
      actor,
      stats: {
        subjectsTotal: (subjects || []).length,
        theoryTotal: (theories || []).length,
        questionsTotal: (questions || []).length,
        testsTotal: (tests || []).length,
        draftCount,
        publishedCount,
        attemptsCount: attemptsCount || 0,
      },
      auditLogs: logs || [],
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải tổng quan quản trị' }, { status: 500 })
  }
}
