import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getDhqghnActor } from '@/lib/dhqghnAuth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const actor = await getDhqghnActor(request)
    if (!actor) {
      return NextResponse.json({ error: 'Vui lòng đăng nhập' }, { status: 401 })
    }

    const db: any = getSupabaseAdmin()
    const { data: bookmarks } = await db
      .from('vnu_user_bookmarks')
      .select('id, item_type, item_id, subject_id, created_at')
      .eq('user_id', actor.id)
      .order('created_at', { ascending: false })

    const list = bookmarks || []
    const subjectIds = Array.from(new Set(list.map((b: any) => b.subject_id).filter(Boolean)))
    const articleIds = list.filter((b: any) => b.item_type === 'article').map((b: any) => b.item_id)
    const questionIds = list.filter((b: any) => b.item_type === 'question').map((b: any) => b.item_id)
    const testIds = list.filter((b: any) => b.item_type === 'test').map((b: any) => b.item_id)

    const [subjRes, artRes, qRes, tRes] = await Promise.all([
      subjectIds.length
        ? db.from('vnu_subjects').select('id, slug, name, short_name').in('id', subjectIds)
        : Promise.resolve({ data: [] }),
      articleIds.length
        ? db.from('vnu_theory_articles').select('id, subject_id, slug, title, summary').in('id', articleIds).eq('status', 'published')
        : Promise.resolve({ data: [] }),
      questionIds.length
        ? db.from('vnu_questions').select('id, subject_id, stem_md, question_type, difficulty').in('id', questionIds).eq('status', 'published')
        : Promise.resolve({ data: [] }),
      testIds.length
        ? db.from('vnu_tests').select('id, subject_id, title, test_type, duration_minutes').in('id', testIds).eq('status', 'published')
        : Promise.resolve({ data: [] }),
    ])

    const subjectMap: Record<string, any> = {}
    for (const s of subjRes.data || []) subjectMap[s.id] = s
    const articleMap: Record<string, any> = {}
    for (const a of artRes.data || []) articleMap[a.id] = a
    const questionMap: Record<string, any> = {}
    for (const q of qRes.data || []) questionMap[q.id] = q
    const testMap: Record<string, any> = {}
    for (const t of tRes.data || []) testMap[t.id] = t

    const enriched = list.map((b: any) => {
      const subj = subjectMap[b.subject_id] || null
      let item: any = null
      let href = '/dhqghn-dashboard'
      if (b.item_type === 'article') {
        item = articleMap[b.item_id] || null
        if (item && subj) href = `/dhqghn-dashboard/theory/${subj.slug}/${item.slug}`
      } else if (b.item_type === 'question') {
        item = questionMap[b.item_id] || null
        if (subj) href = `/dhqghn-dashboard/exercise/${subj.slug}`
      } else if (b.item_type === 'test') {
        item = testMap[b.item_id] || null
        if (subj) href = `/dhqghn-dashboard/test/${subj.slug}`
      }
      return { ...b, subject: subj, item, href }
    })

    return NextResponse.json({ success: true, bookmarks: enriched })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải tài liệu đã lưu' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const actor = await getDhqghnActor(request)
    if (!actor) {
      return NextResponse.json({ error: 'Vui lòng đăng nhập để lưu tài liệu' }, { status: 401 })
    }
    const body = await request.json().catch(() => null)
    const { itemType, itemId, subjectId = null } = body || {}
    if (!['article', 'question', 'test', 'subject'].includes(itemType) || !itemId) {
      return NextResponse.json({ error: 'Dữ liệu đánh dấu không hợp lệ' }, { status: 400 })
    }

    const db: any = getSupabaseAdmin()
    const { error } = await db.from('vnu_user_bookmarks').upsert(
      {
        user_id: actor.id,
        item_type: itemType,
        item_id: itemId,
        subject_id: subjectId || null,
      },
      { onConflict: 'user_id,item_type,item_id' }
    )

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi lưu tài liệu' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const actor = await getDhqghnActor(request)
    if (!actor) return NextResponse.json({ error: 'Vui lòng đăng nhập' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const itemType = searchParams.get('itemType') || ''
    const itemId = searchParams.get('itemId') || ''
    if (!itemType || !itemId) {
      return NextResponse.json({ error: 'Thiếu itemType hoặc itemId' }, { status: 400 })
    }

    const db: any = getSupabaseAdmin()
    const { error } = await db
      .from('vnu_user_bookmarks')
      .delete()
      .eq('user_id', actor.id)
      .eq('item_type', itemType)
      .eq('item_id', itemId)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi xóa đánh dấu' }, { status: 500 })
  }
}
