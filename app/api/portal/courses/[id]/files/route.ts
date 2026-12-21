import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { requirePortalAccess } from '@/lib/portalAuth'

export const dynamic = 'force-dynamic'

async function safeQuery<T = any>(builder: PromiseLike<T>): Promise<any> {
  try {
    return await builder
  } catch (err: any) {
    return { data: [], error: err }
  }
}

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

  const buildFepnFallback = async (fepnSubjectId: string) => {
    const { data: materials } = await safeQuery(
      db
        .from('fepn_materials')
        .select('id, title, type, url, description, created_at, updated_at')
        .eq('subject_id', fepnSubjectId)
        .order('created_at', { ascending: false })
    )

    const list = Array.isArray(materials) ? materials : []
    const typeFolders = Array.from(new Set(list.map((m: any) => String(m.type || 'Tài liệu khác'))))
    const folders = typeFolders.map((name, idx) => ({
      id: `folder-${idx}`,
      name,
      parent_id: null,
    }))
    const folderIdByName = new Map(folders.map((f) => [f.name, f.id]))

    const files = list.map((m: any) => ({
      id: String(m.id),
      folder_id: folderIdByName.get(String(m.type || 'Tài liệu khác')) || null,
      title: m.title,
      file_type: String(m.type || 'Tài liệu'),
      url: m.url || '',
      size_bytes: null,
      uploaded_by_name: 'Học liệu FEPN (đã tích hợp)',
      created_at: m.created_at,
      updated_at: m.updated_at || m.created_at,
      is_published: true,
    }))

    return { folders, files }
  }

  if (courseId.startsWith('fepn-')) {
    const { folders, files } = await buildFepnFallback(courseId.slice(5))
    return NextResponse.json({ folders, files, dataSource: 'native_fepn_sync' })
  }

  if (courseId.startsWith('vnu-')) {
    return NextResponse.json({ folders: [], files: [], dataSource: 'native_vnu_sync' })
  }

  const [courseRes, folderRes, fileRes] = await Promise.all([
    safeQuery(db.from('portal_courses').select('id, source_table, source_id').eq('id', courseId).maybeSingle()),
    safeQuery(db.from('portal_folders').select('*').eq('course_id', courseId).is('deleted_at', null).order('sort_order', { ascending: true }).order('name', { ascending: true })),
    safeQuery(db.from('portal_files').select('*').eq('course_id', courseId).is('deleted_at', null).order('created_at', { ascending: false })),
  ])

  const normalizedFiles = (Array.isArray(fileRes?.data) ? fileRes.data : [])
    .filter((f: any) => actor.isAdmin || (f.is_hidden !== true && f.is_published !== false))
    .map((f: any) => ({
      ...f,
      title: f.title || f.name || 'Tài liệu',
      url: f.url || f.external_url || '',
      uploaded_by_name: f.uploaded_by_name || f.uploader_name || 'VNU Portal',
      is_published: f.is_hidden !== true && f.is_published !== false,
    }))

  // Seamlessly pull native FEPN materials when the course originated from fepn_subjects and files haven't been duplicated yet
  if (
    normalizedFiles.length === 0 &&
    courseRes?.data?.source_table === 'fepn_subjects' &&
    courseRes?.data?.source_id
  ) {
    const { folders, files } = await buildFepnFallback(String(courseRes.data.source_id))
    return NextResponse.json({ folders, files, dataSource: 'native_fepn_sync' })
  }

  return NextResponse.json({
    folders: Array.isArray(folderRes?.data) ? folderRes.data : [],
    files: normalizedFiles,
    dataSource: 'portal',
  })
}
