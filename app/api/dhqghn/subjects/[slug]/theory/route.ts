import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getDhqghnActor } from '@/lib/dhqghnAuth'

export const dynamic = 'force-dynamic'

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params
    const db: any = getSupabaseAdmin()
    const actor = await getDhqghnActor(request)

    const { data: subject } = await db
      .from('vnu_subjects')
      .select('id, slug, name, short_name, code, icon, thumbnail_url, description, unit_label, status, enable_theory, enable_exercise, enable_test')
      .eq('slug', slug)
      .is('deleted_at', null)
      .in('status', ['published', 'coming_soon'])
      .maybeSingle()

    if (!subject) {
      return NextResponse.json({ error: 'Không tìm thấy học phần' }, { status: 404 })
    }

    const [{ data: units }, { data: articles }] = await Promise.all([
      db
        .from('vnu_units')
        .select('id, parent_id, slug, title, unit_type, description, sort_order')
        .eq('subject_id', subject.id)
        .is('deleted_at', null)
        .eq('status', 'published')
        .order('sort_order', { ascending: true }),
      db
        .from('vnu_theory_articles')
        .select('id, unit_id, slug, title, summary, reading_time_minutes, sort_order, published_at')
        .eq('subject_id', subject.id)
        .is('deleted_at', null)
        .eq('status', 'published')
        .order('sort_order', { ascending: true }),
    ])

    let completedArticleIds: string[] = []
    let bookmarkedArticleIds: string[] = []

    if (actor) {
      const [{ data: prog }, { data: bm }] = await Promise.all([
        db
          .from('vnu_user_progress')
          .select('article_id')
          .eq('user_id', actor.id)
          .eq('subject_id', subject.id)
          .eq('is_completed', true),
        db
          .from('vnu_user_bookmarks')
          .select('item_id')
          .eq('user_id', actor.id)
          .eq('item_type', 'article')
          .eq('subject_id', subject.id),
      ])
      completedArticleIds = (prog || []).map((r: any) => r.article_id).filter(Boolean)
      bookmarkedArticleIds = (bm || []).map((r: any) => r.item_id).filter(Boolean)
    }

    return NextResponse.json({
      success: true,
      subject,
      units: units || [],
      articles: articles || [],
      completedArticleIds,
      bookmarkedArticleIds,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải danh sách bài lý thuyết' }, { status: 500 })
  }
}
