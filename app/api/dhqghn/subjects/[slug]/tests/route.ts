import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { validateSafeRedirectUrl } from '@/lib/dhqghnUtils'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params
    const db: any = getSupabaseAdmin()

    const { data: subject } = await db
      .from('vnu_subjects')
      .select('id, slug, name, short_name, code, status, enable_test')
      .eq('slug', slug)
      .is('deleted_at', null)
      .in('status', ['published', 'coming_soon'])
      .maybeSingle()

    if (!subject) {
      return NextResponse.json({ error: 'Không tìm thấy học phần' }, { status: 404 })
    }

    const { data: tests } = await db
      .from('vnu_tests')
      .select('id, title, test_type, question_count, duration_minutes, source_label, description, exam_id, external_url, button_label, status, sort_order')
      .eq('subject_id', subject.id)
      .is('deleted_at', null)
      .in('status', ['published', 'coming_soon'])
      .order('sort_order', { ascending: true })

    const sanitizedTests = (tests || []).map((t: any) => {
      let launchHref = ''
      let isExternal = false
      if (t.exam_id && String(t.exam_id).trim()) {
        // Liên kết trực tiếp đến hệ thống thi trực tuyến ĐHQGHN có sẵn của SenExam, tuyệt đối không truyền token/PII qua URL
        launchHref = `/university-exams/${encodeURIComponent(String(t.exam_id).trim())}`
      } else if (t.external_url) {
        const check = validateSafeRedirectUrl(t.external_url)
        if (check.valid && check.url) {
          launchHref = check.url
          isExternal = Boolean(check.isExternal)
        }
      }

      return {
        id: t.id,
        title: t.title,
        test_type: t.test_type,
        question_count: t.question_count,
        duration_minutes: t.duration_minutes,
        source_label: t.source_label,
        description: t.description,
        button_label: t.button_label || 'Làm bài',
        status: t.status,
        launchHref,
        isExternal,
      }
    })

    return NextResponse.json({
      success: true,
      subject,
      tests: sanitizedTests,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải danh mục đề kiểm tra' }, { status: 500 })
  }
}
