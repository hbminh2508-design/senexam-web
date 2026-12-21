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
  const db: any = getSupabaseAdmin()

  if (courseId.startsWith('fepn-')) {
    const rawId = courseId.slice(5)
    const { data: materials } = await db
      .from('fepn_materials')
      .select('id, title, type, url, description, created_at, updated_at')
      .eq('subject_id', rawId)
      .order('created_at', { ascending: false })
      .catch(() => ({ data: [] }))

    const typeFolders = Array.from(new Set((materials || []).map((m: any) => String(m.type || 'Tài liệu khác'))))
    const folders = typeFolders.map((name, idx) => ({
      id: `folder-${idx}`,
      name,
      parent_id: null,
    }))
    const folderIdByName = new Map(folders.map((f) => [f.name, f.id]))

    const files = (materials || []).map((m: any) => ({
      id: String(m.id),
      folder_id: folderIdByName.get(String(m.type || 'Tài liệu khác')) || null,
      title: m.title,
      file_type: String(m.type || 'Tài liệu'),
      url: m.url || '',
      size_bytes: null,
      uploaded_by_name: 'Kho học liệu FEPN',
      created_at: m.created_at,
      updated_at: m.updated_at || m.created_at,
      is_published: true,
    }))

    return NextResponse.json({ folders, files, dataSource: 'legacy_fallback' })
  }

  if (courseId.startsWith('vnu-')) {
    return NextResponse.json({ folders: [], files: [], dataSource: 'legacy_fallback' })
  }

  const [folderRes, fileRes] = await Promise.all([
    db.from('portal_folders').select('*').eq('course_id', courseId).is('deleted_at', null).order('sort_order', { ascending: true }).order('name', { ascending: true }).catch(() => ({ data: [] })),
    db.from('portal_files').select('*').eq('course_id', courseId).is('deleted_at', null).order('created_at', { ascending: false }).catch(() => ({ data: [] })),
  ])

  const files = (fileRes?.data || []).filter((f: any) => actor.isAdmin || f.is_published !== false)

  return NextResponse.json({
    folders: folderRes?.data || [],
    files,
    dataSource: 'portal',
  })
}
