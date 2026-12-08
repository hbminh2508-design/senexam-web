import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabaseAdmin'
import { chatUuid } from '@/lib/senChatAlertsServer'
import { getEffectivePlanTier } from '@/lib/vipMembership'
import {
  validateChatFileSize,
  validateGroupStorageQuota,
  GROUP_STORAGE_QUOTA_BYTES,
  formatBytes,
} from '@/lib/chatLimits'
import { uploadEncryptedImageToDrive } from '@/lib/senChatDriveService'

export const dynamic = 'force-dynamic'

const uploadRateLimitStore = new Map<string, number[]>()

function isValidDirectStoragePath(storagePath: unknown, conversationId: string): storagePath is string {
  if (typeof storagePath !== 'string') return false
  if (storagePath.includes('..') || storagePath.includes('\\')) return false
  if (!storagePath.startsWith(`${conversationId}/`)) return false
  return /^[0-9a-f-]+\/[A-Za-z0-9._-]+\.enc$/i.test(storagePath)
}

async function verifyConversationUploadAccess(
  supabaseAdmin: ReturnType<typeof getSupabaseAdmin>,
  conversationId: string,
  userId: string
): Promise<{ allowed: boolean; isGroup: boolean }> {
  if (!chatUuid.test(conversationId)) {
    return { allowed: false, isGroup: false }
  }

  const { data: member } = await supabaseAdmin
    .from('chat_members')
    .select('id')
    .eq('conversation_id', conversationId)
    .eq('user_id', userId)
    .maybeSingle()

  const { data: convCheck } = await supabaseAdmin
    .from('chat_conversations')
    .select('id, type, created_by')
    .eq('id', conversationId)
    .maybeSingle()

  if (member) {
    return { allowed: true, isGroup: convCheck?.type === 'group' }
  }

  if (!convCheck) {
    try {
      await supabaseAdmin.from('chat_conversations').insert({
        id: conversationId,
        type: 'direct',
        created_by: userId,
      })
      await supabaseAdmin.from('chat_members').insert({
        conversation_id: conversationId,
        user_id: userId,
        role: 'member',
      })
      return { allowed: true, isGroup: false }
    } catch {
      return { allowed: false, isGroup: false }
    }
  }

  if (convCheck.type === 'group') {
    return { allowed: false, isGroup: true }
  }

  if (convCheck.created_by === userId) {
    try {
      await supabaseAdmin.from('chat_members').insert({
        conversation_id: conversationId,
        user_id: userId,
        role: 'member',
      })
    } catch {}
    return { allowed: true, isGroup: false }
  }

  const { data: existingMembers } = await supabaseAdmin
    .from('chat_members')
    .select('user_id')
    .eq('conversation_id', conversationId)

  if (existingMembers && existingMembers.length === 1) {
    const peerId = existingMembers[0].user_id
    const { data: friendships } = await supabaseAdmin
      .from('chat_friendships')
      .select('status')
      .or(
        `and(user_id.eq.${userId},friend_id.eq.${peerId}),and(user_id.eq.${peerId},friend_id.eq.${userId})`
      )
    const isAcceptedFriend =
      Array.isArray(friendships) &&
      friendships.some((f) => f.status === 'accepted') &&
      !friendships.some((f) => f.status === 'blocked')
    if (isAcceptedFriend) {
      try {
        await supabaseAdmin.from('chat_members').insert({
          conversation_id: conversationId,
          user_id: userId,
          role: 'member',
        })
      } catch {}
      return { allowed: true, isGroup: false }
    }
  }

  return { allowed: false, isGroup: false }
}

function checkUploadRateLimit(userId: string, maxReqs = 20, windowMs = 60000): { allowed: boolean; retryAfter?: number } {
  const now = Date.now()
  const list = uploadRateLimitStore.get(userId) || []
  const windowStart = now - windowMs
  const recent = list.filter(t => t > windowStart)
  if (recent.length >= maxReqs) {
    const retryAfter = Math.ceil((recent[0] + windowMs - now) / 1000)
    return { allowed: false, retryAfter: Math.max(1, retryAfter) }
  }
  recent.push(now)
  uploadRateLimitStore.set(userId, recent)
  return { allowed: true }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })
    }

    // Rate limit tải tệp chống spam / cạn kiệt tài nguyên
    const rateCheck = checkUploadRateLimit(user.id, 20, 60000)
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: `Tần suất tải tệp quá nhanh. Vui lòng chờ ${rateCheck.retryAfter} giây.` },
        { status: 429, headers: { 'Retry-After': String(rateCheck.retryAfter) } }
      )
    }

    const supabaseAdmin = getSupabaseAdmin()

    // 1. Đọc thông tin gói dịch vụ từ hồ sơ người dùng để xác định hạn mức tệp
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('vip_expires_at, plan_tier')
      .eq('id', user.id)
      .maybeSingle()

    const effectiveTier = getEffectivePlanTier(profile)

    const contentType = request.headers.get('content-type') || ''

    // 2. XỬ LÝ INTENT PRE-CHECK, PREPARE_UPLOAD HOẶC COMPLETE_DIRECT_UPLOAD
    if (contentType.includes('application/json')) {
      const body = await request.json().catch(() => ({}))
      const {
        action,
        conversationId,
        fileSizeBytes,
        fileName,
        fileType = 'file',
        storagePath,
        encryptedFileName,
        encryptedMimeType,
        encryptedThumbnail,
        encryptedFileHash,
        messageId,
      } = body

      if (!conversationId || typeof fileSizeBytes !== 'number' || !Number.isFinite(fileSizeBytes) || fileSizeBytes <= 0) {
        return NextResponse.json({ error: 'Thiếu conversationId hoặc fileSizeBytes không hợp lệ' }, { status: 400 })
      }

      const access = await verifyConversationUploadAccess(supabaseAdmin, conversationId, user.id)
      if (!access.allowed) {
        return NextResponse.json({ error: 'Bạn không phải thành viên của cuộc hội thoại này' }, { status: 403 })
      }

      // Kiểm tra hạn mức dung lượng nhóm 15GB nếu là cuộc trò chuyện nhóm (fail-closed khi RPC lỗi)
      if (access.isGroup) {
        const { data: usageData, error: usageErr } = await supabaseAdmin.rpc('get_conversation_storage_usage', {
          p_conversation_id: conversationId,
          p_caller_id: user.id,
        })
        if (usageErr || !usageData || usageData.success === false) {
          return NextResponse.json({ error: 'Không thể xác minh dung lượng nhóm lúc này.' }, { status: 503 })
        }
        const usedBytes = Number(usageData.used_bytes || 0)
        const groupValidation = validateGroupStorageQuota(usedBytes, fileSizeBytes)
        if (!groupValidation.allowed) {
          return NextResponse.json(
            {
              error: groupValidation.error,
              allowed: false,
              isGroupQuotaExceeded: true,
              groupUsedBytes: usedBytes,
              groupQuotaBytes: GROUP_STORAGE_QUOTA_BYTES,
            },
            { status: 413 }
          )
        }
      }

      // Kiểm tra hạn mức kích thước tệp theo gói
      const validation = validateChatFileSize(fileSizeBytes, effectiveTier)
      if (!validation.allowed) {
        return NextResponse.json(
          {
            error: validation.error,
            allowed: false,
            limitBytes: validation.limitBytes,
            fileSizeBytes: validation.fileSizeBytes,
            currentTier: validation.currentTier,
            suggestedTier: validation.suggestedTier,
            upgradeUrl: validation.upgradeUrl,
          },
          { status: 413 }
        )
      }

      // NẾU LÀ ACTION PREPARE_UPLOAD (Chuẩn bị upload trực tiếp lên Storage cho file lớn)
      if (action === 'prepare_upload') {
        const generatedPath = `${conversationId}/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.enc`
        const storageBucket = 'sen-chat-attachments'
        try {
          await supabaseAdmin.storage.createBucket(storageBucket, { public: false })
        } catch {}
        try {
          await supabaseAdmin.storage.createBucket('chat_attachments', { public: false })
        } catch {}

        let usedBucket = storageBucket
        let signedUploadUrl: string | null = null
        let signedToken: string | null = null
        try {
          const { data: signedData } = await supabaseAdmin.storage
            .from(storageBucket)
            .createSignedUploadUrl(generatedPath)
          if (signedData) {
            signedUploadUrl = signedData.signedUrl
            signedToken = signedData.token
          } else {
            // Fallback sang bucket chat_attachments
            const { data: fallbackSigned } = await supabaseAdmin.storage
              .from('chat_attachments')
              .createSignedUploadUrl(generatedPath)
            if (fallbackSigned) {
              usedBucket = 'chat_attachments'
              signedUploadUrl = fallbackSigned.signedUrl
              signedToken = fallbackSigned.token
            }
          }
        } catch (sErr) {
          console.warn('[SEN_CHAT_UPLOAD] createSignedUploadUrl warning:', sErr)
        }

        return NextResponse.json({
          allowed: true,
          limitBytes: validation.limitBytes,
          currentTier: validation.currentTier,
          storageProvider: 'supabase_storage',
          storageBucket: usedBucket,
          storagePath: generatedPath,
          signedUploadUrl,
          token: signedToken,
        })
      }

      // NẾU LÀ ACTION COMPLETE_DIRECT_UPLOAD (Sau khi client đã upload blob lên Supabase Storage)
      if (action === 'complete_direct_upload') {
        if (!isValidDirectStoragePath(storagePath, conversationId)) {
          return NextResponse.json({ error: 'Đường dẫn tệp (storagePath) không hợp lệ hoặc không thuộc hội thoại này' }, { status: 400 })
        }

        const driveFileId = `supabase:${storagePath}`

        const { data: attachmentRecord, error: dbErr } = await supabaseAdmin
          .from('chat_attachments')
          .insert({
            conversation_id: conversationId,
            message_id: messageId || null,
            uploader_id: user.id,
            drive_file_id: driveFileId,
            storage_provider: 'supabase_storage',
            storage_path: storagePath,
            encrypted_file_hash: encryptedFileHash || 'sha256-unverified',
            file_size_bytes: fileSizeBytes,
            mime_type: 'application/octet-stream',
            file_name_encrypted: encryptedFileName || null,
            mime_type_encrypted: encryptedMimeType || null,
            thumbnail_encrypted: encryptedThumbnail || null,
            is_deleted: false,
            expires_at: null,
            is_pinned_permanent: true,
          })
          .select()
          .single()

        if (dbErr) {
          console.error('[SEN_CHAT_UPLOAD] Lỗi lưu metadata chat_attachments:', dbErr)
          return NextResponse.json({ error: 'Lỗi ghi nhận metadata tệp' }, { status: 500 })
        }

        return NextResponse.json({
          success: true,
          attachment: {
            id: attachmentRecord.id,
            driveFileId,
            storageProvider: 'supabase_storage',
            storagePath,
            fileSizeBytes,
            createdAt: attachmentRecord.created_at,
            expiresAt: attachmentRecord.expires_at,
          },
        })
      }

      return NextResponse.json({
        allowed: true,
        limitBytes: validation.limitBytes,
        currentTier: validation.currentTier,
      })
    }

    // 3. XỬ LÝ TẢI LÊN MULTIPART/FORM-DATA THỰC TẾ
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const conversationId = formData.get('conversationId') as string | null
    const fileType = (formData.get('fileType') as string | null) || 'file'
    const declaredSize = parseInt(formData.get('fileSizeBytes') as string || '0', 10)
    const encryptedFileName = formData.get('encryptedFileName') as string || ''
    const encryptedMimeType = formData.get('encryptedMimeType') as string || ''
    const encryptedThumbnail = formData.get('encryptedThumbnail') as string || ''
    const encryptedFileHash = formData.get('encryptedFileHash') as string || ''
    const messageId = formData.get('messageId') as string || null

    if (!file || !conversationId) {
      return NextResponse.json({ error: 'Thiếu file dữ liệu hoặc conversationId' }, { status: 400 })
    }

    const access = await verifyConversationUploadAccess(supabaseAdmin, conversationId, user.id)
    if (!access.allowed) {
      return NextResponse.json({ error: 'Bạn không phải thành viên của cuộc hội thoại này' }, { status: 403 })
    }

    // KIỂM TRA HẠN MỨC SERVER-SIDE (TUYỆT ĐỐI KHÔNG TIN CLIENT)
    // Kiểm tra cả declaredSize và actual file.size từ stream blob nhận được
    const actualSizeBytes = file.size
    const validationDeclared = validateChatFileSize(declaredSize || actualSizeBytes, effectiveTier)
    const validationActual = validateChatFileSize(actualSizeBytes, effectiveTier)

    if (!validationDeclared.allowed || !validationActual.allowed) {
      const failValidation = !validationActual.allowed ? validationActual : validationDeclared
      return NextResponse.json(
        {
          error: failValidation.error,
          allowed: false,
          limitBytes: failValidation.limitBytes,
          fileSizeBytes: actualSizeBytes,
          currentTier: failValidation.currentTier,
          suggestedTier: failValidation.suggestedTier,
          upgradeUrl: failValidation.upgradeUrl,
        },
        { status: 413 }
      )
    }

    // KIỂM TRA HẠN MỨC DUNG LƯỢNG NHÓM 15GB NẾU LÀ GROUP CONVERSATION (fail-closed khi RPC lỗi)
    if (access.isGroup) {
      const { data: usageData, error: usageErr } = await supabaseAdmin.rpc('get_conversation_storage_usage', {
        p_conversation_id: conversationId,
        p_caller_id: user.id,
      })
      if (usageErr || !usageData || usageData.success === false) {
        return NextResponse.json({ error: 'Không thể xác minh dung lượng nhóm lúc này.' }, { status: 503 })
      }
      const usedBytes = Number(usageData.used_bytes || 0)
      const groupValidation = validateGroupStorageQuota(usedBytes, actualSizeBytes)
      if (!groupValidation.allowed) {
        return NextResponse.json(
          {
            error: groupValidation.error,
            allowed: false,
            isGroupQuotaExceeded: true,
            groupUsedBytes: usedBytes,
            groupQuotaBytes: GROUP_STORAGE_QUOTA_BYTES,
          },
          { status: 413 }
        )
      }
    }

    // Chuyển File sang Buffer nhị phân
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    let driveFileId: string | null = null
    let storageProvider: 'google_drive' | 'supabase_storage' = 'google_drive'
    let storagePath: string | null = null

    // 4. ĐIỀU PHỐI NƠI LƯU TRỮ THEO ĐẶC TẢ P4:
    // - Ảnh: Luôn lưu qua Google Drive API (chỉ chứa blob mã hóa nhị phân).
    // - Video và các tệp khác: Lưu trữ qua Supabase Storage.
    if (fileType === 'image') {
      try {
        const driveResult = await uploadEncryptedImageToDrive({
          buffer,
          fileName: `senchat-img-${Date.now()}-${user.id.substring(0, 8)}.enc`,
          mimeType: 'application/octet-stream',
        })
        driveFileId = driveResult.fileId
        storageProvider = 'google_drive'
      } catch (driveErr: any) {
        console.error('[SEN_CHAT_UPLOAD] Lỗi tải lên Google Drive:', driveErr)
        return NextResponse.json(
          { error: `Lỗi kết nối lưu trữ Google Drive: ${driveErr?.message || 'Không thể lưu trữ tệp'}` },
          { status: 502 }
        )
      }
    } else {
      // Video và tệp khác: Lưu qua Supabase Storage bucket 'chat_attachments'
      storageProvider = 'supabase_storage'
      const filePath = `${conversationId}/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.enc`

      // Đảm bảo bucket tồn tại
      try {
        await supabaseAdmin.storage.createBucket('chat_attachments', { public: false })
      } catch {}

      const { data: storageUpload, error: storageErr } = await supabaseAdmin.storage
        .from('chat_attachments')
        .upload(filePath, buffer, {
          contentType: 'application/octet-stream',
          upsert: true,
        })

      if (storageErr) {
        console.error('[SEN_CHAT_UPLOAD] Lỗi Supabase Storage:', storageErr)
        return NextResponse.json(
          { error: `Lỗi tải lên tệp: ${storageErr.message}` },
          { status: 500 }
        )
      }

      storagePath = filePath
      driveFileId = `supabase:${filePath}`
    }

    // 5. GHI RECORD VÀO BẢNG CHAT_ATTACHMENTS
    const { data: attachmentRecord, error: dbErr } = await supabaseAdmin
      .from('chat_attachments')
      .insert({
        conversation_id: conversationId,
        message_id: messageId || null,
        uploader_id: user.id,
        drive_file_id: driveFileId,
        storage_provider: storageProvider,
        storage_path: storagePath,
        encrypted_file_hash: encryptedFileHash || 'sha256-unverified',
        file_size_bytes: actualSizeBytes,
        mime_type: 'application/octet-stream',
        file_name_encrypted: encryptedFileName || null,
        mime_type_encrypted: encryptedMimeType || null,
        thumbnail_encrypted: encryptedThumbnail || null,
        is_deleted: false,
        expires_at: null,
        is_pinned_permanent: true,
      })
      .select()
      .single()

    if (dbErr) {
      console.error('[SEN_CHAT_UPLOAD] Lỗi lưu metadata chat_attachments:', dbErr)
      return NextResponse.json({ error: 'Lỗi ghi nhận metadata tệp' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      attachment: {
        id: attachmentRecord.id,
        driveFileId,
        storageProvider,
        storagePath,
        fileSizeBytes: actualSizeBytes,
        createdAt: attachmentRecord.created_at,
        expiresAt: attachmentRecord.expires_at,
      },
    })
  } catch (err: any) {
    console.error('[SEN_CHAT_UPLOAD] Lỗi xử lý ngoại lệ:', err)
    return NextResponse.json({ error: err?.message || 'Lỗi xử lý tệp tải lên' }, { status: 500 })
  }
}
