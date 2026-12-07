import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getDhqghnActor } from '@/lib/dhqghnAuth'
import { sanitizeTheoryHtml } from '@/lib/dhqghnUtils'

export const dynamic = 'force-dynamic'

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string; lessonSlug: string }> }
) {
  try {
    const { slug, lessonSlug } = await context.params
    const db: any = getSupabaseAdmin()
    const actor = await getDhqghnActor(request)

    const { data: subject } = await db
      .from('vnu_subjects')
      .select('id, slug, name, short_name, code, unit_label, status, enable_theory, enable_exercise')
      .eq('slug', slug)
      .is('deleted_at', null)
      .in('status', ['published', 'coming_soon'])
      .maybeSingle()

    if (!subject) {
      return NextResponse.json({ error: 'Không tìm thấy học phần' }, { status: 404 })
    }

    const { data: allArticles } = await db
      .from('vnu_theory_articles')
      .select('id, unit_id, slug, title, sort_order')
      .eq('subject_id', subject.id)
      .is('deleted_at', null)
      .eq('status', 'published')
      .order('sort_order', { ascending: true })

    const { data: article } = await db
      .from('vnu_theory_articles')
      .select('*')
      .eq('subject_id', subject.id)
      .eq('slug', lessonSlug)
      .is('deleted_at', null)
      .eq('status', 'published')
      .maybeSingle()

    if (!article) {
      return NextResponse.json({ error: 'Bài lý thuyết không tồn tại hoặc chưa xuất bản' }, { status: 404 })
    }

    const ordered = allArticles || []
    const currentIdx = ordered.findIndex((a: any) => a.id === article.id)
    const prevArticle = currentIdx > 0 ? ordered[currentIdx - 1] : null
    const nextArticle = currentIdx >= 0 && currentIdx < ordered.length - 1 ? ordered[currentIdx + 1] : null

    let unit = null
    if (article.unit_id) {
      const { data: u } = await db
        .from('vnu_units')
        .select('id, slug, title, unit_type')
        .eq('id', article.unit_id)
        .maybeSingle()
      unit = u
    }

    let sources: any[] = []
    if (Array.isArray(article.source_ids) && article.source_ids.length > 0) {
      const { data: srcData } = await db
        .from('vnu_sources')
        .select('id, title, author_or_org, published_year, url_or_file, verification_status, license_note')
        .in('id', article.source_ids)
      sources = srcData || []
    }

    let progress = null
    let highlights: any[] = []
    let note = null
    let isBookmarked = false

    if (actor) {
      const [{ data: prog }, { data: hl }, { data: nt }, { data: bm }] = await Promise.all([
        db
          .from('vnu_user_progress')
          .select('is_completed, scroll_percent, last_position_json, last_accessed_at')
          .eq('user_id', actor.id)
          .eq('article_id', article.id)
          .maybeSingle(),
        db
          .from('vnu_user_highlights')
          .select('*')
          .eq('user_id', actor.id)
          .eq('article_id', article.id)
          .order('created_at', { ascending: true }),
        db
          .from('vnu_user_notes')
          .select('content, updated_at')
          .eq('user_id', actor.id)
          .eq('article_id', article.id)
          .maybeSingle(),
        db
          .from('vnu_user_bookmarks')
          .select('id')
          .eq('user_id', actor.id)
          .eq('item_type', 'article')
          .eq('item_id', article.id)
          .maybeSingle(),
      ])
      progress = prog || null
      highlights = hl || []
      note = nt || null
      isBookmarked = Boolean(bm)
    }

    return NextResponse.json({
      success: true,
      subject,
      unit,
      article: {
        ...article,
        content_md: sanitizeTheoryHtml(article.content_md || ''),
      },
      sources,
      prevArticle,
      nextArticle,
      progress,
      highlights,
      note,
      isBookmarked,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải bài lý thuyết' }, { status: 500 })
  }
}
