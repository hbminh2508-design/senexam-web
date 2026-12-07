import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { logDhqghnAudit, requireDhqghnRole } from '@/lib/dhqghnAuth'

export const dynamic = 'force-dynamic'

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
])

export async function POST(request: Request) {
  try {
    const actor = await requireDhqghnRole(request, 'editor')
    if (!actor) return NextResponse.json({ error: 'Không có quyền tải tệp lên' }, { status: 403 })

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const folder = String(formData.get('folder') || 'general').replace(/[^a-z0-9-_]/gi, '')

    if (!file) return NextResponse.json({ error: 'Không tìm thấy tệp' }, { status: 400 })
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json({ error: 'Chỉ hỗ trợ ảnh (PNG/JPG/WebP/GIF) hoặc PDF' }, { status: 400 })
    }
    if (file.size > 15 * 1024 * 1024) {
      return NextResponse.json({ error: 'Dung lượng tệp tối đa là 15MB' }, { status: 400 })
    }

    const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '')
    const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

    const arrayBuffer = await file.arrayBuffer()
    const db: any = getSupabaseAdmin()

    const { error: uploadErr } = await db.storage
      .from('vnu-assets')
      .upload(fileName, Buffer.from(arrayBuffer), {
        contentType: file.type,
        upsert: false,
      })

    if (uploadErr) {
      return NextResponse.json({ error: uploadErr.message }, { status: 500 })
    }

    const { data: pub } = db.storage.from('vnu-assets').getPublicUrl(fileName)
    await logDhqghnAudit(actor, 'upload', 'asset', fileName, { mime: file.type, size: file.size })

    return NextResponse.json({
      success: true,
      url: pub?.publicUrl || '',
      path: fileName,
      name: file.name,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi tải tệp lên Supabase Storage' }, { status: 500 })
  }
}
