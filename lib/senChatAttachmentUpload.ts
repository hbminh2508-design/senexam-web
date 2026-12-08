import { validateChatFileSize, formatBytes } from '@/lib/chatLimits'
import {
  DEFAULT_CHUNK_SIZE,
  generateFileKey,
  encryptFileToBlob,
  encryptFileMetadata,
  stripExifAndProcessImage,
  bytesToBase64,
} from '@/lib/senChatChunkCrypto'
import { supabase } from '@/lib/supabaseClient'

export type ChatAttachmentUpload = {
  id: string
  fileKeyBase64: string
  driveFileId?: string
  storageProvider: string
  storagePath?: string
  fileName: string
  fileSize: number
  mimeType: string
  fileType: 'image' | 'video' | 'file'
  expiresAt?: string
}

export class ChatAttachmentLimitError extends Error {
  constructor(message: string, public suggestedTier?: string, public upgradeUrl?: string) {
    super(message)
  }
}

function ensureActive(signal: AbortSignal) {
  if (signal.aborted) throw new DOMException('Đã hủy tải tệp.', 'AbortError')
}

export async function uploadChatAttachment({
  file, conversationId, userPlanTier, signal, compressImage = true, expectedUserId, onProgress,
}: {
  file: File
  conversationId: string
  userPlanTier: string | null
  signal: AbortSignal
  compressImage?: boolean
  expectedUserId?: string
  onProgress: (percent: number, status: string) => void
}): Promise<ChatAttachmentUpload> {
  ensureActive(signal)
  if (!file.size) throw new Error('Tệp không có nội dung.')
  const validation = validateChatFileSize(file.size, userPlanTier)
  if (!validation.allowed) {
    throw new ChatAttachmentLimitError(validation.error || 'Tệp vượt quá hạn mức của gói hiện tại.', validation.suggestedTier, validation.upgradeUrl)
  }

  const isImage = file.type.startsWith('image/')
  const fileType = isImage ? 'image' : file.type.startsWith('video/') ? 'video' : 'file'
  let progress = 5
  const setProgress = (percent: number) => { progress = percent }
  const setStatusText = (status: string) => { if (!signal.aborted) onProgress(progress, status) }
  setStatusText('Đang xử lý tệp…')

  let processedBlob: Blob = file

  // Nếu là ảnh: Tự động loại bỏ metadata GPS/EXIF và nén tùy chọn
  if (isImage) {
    processedBlob = await stripExifAndProcessImage(file, {
      compress: compressImage,
      quality: 0.85,
    })
  }

  ensureActive(signal)
  setProgress(20)
  setStatusText('Đang sinh khóa ngẫu nhiên AES-256-GCM cho tệp...')

  // 1. Sinh khóa ngẫu nhiên 256-bit độc lập cho tệp
  const fileKey = generateFileKey()
  const fileKeyBase64 = bytesToBase64(fileKey)

  setProgress(35)
  setStatusText('Đang mã hóa dữ liệu theo từng chunk AES-256-GCM...')

  // 2. Mã hóa stream theo từng chunk bằng AES-256-GCM không nạp toàn bộ file vào RAM
  const encryptedFileBlob = await encryptFileToBlob(
    processedBlob,
    fileKey,
    {
      chunkSize: DEFAULT_CHUNK_SIZE,
      signal,
      onProgress: (processed, total, percent) => {
        const mappedProgress = 35 + Math.round((percent * 20) / 100)
        setProgress(mappedProgress)
        setStatusText(
          `Đang mã hóa chunk AES-256-GCM (${formatBytes(processed)} / ${formatBytes(total)})...`
        )
      },
    }
  )

  // 3. Mã hóa metadata (tên tệp, mime type, kích thước)
  const mimeType = processedBlob.type || file.type || 'application/octet-stream'
  const fileName = isImage && mimeType === 'image/jpeg' && mimeType !== file.type
    ? file.name.replace(/\.[^.]+$/, '') + '.jpg'
    : file.name
  const encryptedMetadata = await encryptFileMetadata(
    {
      name: fileName,
      mimeType,
      size: file.size,
      thumbnail: null,
    },
    fileKey
  )

  setProgress(60)
  setStatusText(
    isImage
      ? 'Đang gửi blob mã hóa lên Google Drive bảo mật...'
      : 'Đang gửi blob mã hóa lên Supabase Storage...'
  )

  // 4.1 Lấy phiên đăng nhập Supabase và làm mới nếu sắp hết hạn
  let token: string | null = null
  try {
    let { data: authData } = await supabase.auth.getSession()
    if (
      !authData?.session ||
      (authData.session.expires_at &&
        authData.session.expires_at * 1000 - Date.now() < 60000)
    ) {
      try {
        const { data: refData } = await supabase.auth.refreshSession()
        if (refData?.session) authData = refData
      } catch {}
    }
    if (!expectedUserId || authData?.session?.user.id === expectedUserId) {
      token = authData?.session?.access_token || null
    }
  } catch {}

  // Fallback cho Safari / ITP: Tìm token trong localStorage nếu getSession() trả về rỗng
  if (!token && !expectedUserId && typeof window !== 'undefined') {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
          const val = localStorage.getItem(k)
          if (val) {
            const parsed = JSON.parse(val)
            const candidate = Array.isArray(parsed) ? parsed[0] : (parsed?.access_token || parsed?.token)
            if (typeof candidate === 'string' && candidate.length > 20) {
              token = candidate
              break
            }
          }
        }
      }
    } catch {}
  }

  ensureActive(signal)
  if (!token) {
    throw new Error('Chưa đăng nhập. Vui lòng đăng nhập lại để tiếp tục.')
  }

  let finalAttachment: Pick<ChatAttachmentUpload, 'id' | 'driveFileId' | 'storageProvider' | 'storagePath' | 'expiresAt'> | null = null

  // Phân luồng:
  // - Nếu là tệp lớn (> 4MB sau mã hóa) hoặc không phải ảnh (video, ipa, zip, binary): Upload trực tiếp lên Supabase Storage
  // - Nếu là ảnh <= 4MB sau mã hóa: Tiếp tục gửi qua FormData để xử lý lưu trữ Google Drive API bảo mật
  const isDirectStorageUpload = !isImage || encryptedFileBlob.size > 4 * 1024 * 1024

  if (isDirectStorageUpload) {
    setProgress(60)
    setStatusText('Đang khởi tạo tải lên trực tiếp kho lưu trữ...')

    // B1. Gọi API prepare_upload để xác thực hạn mức & lấy storagePath / signed URL
    const prepRes = await fetch(`/api/chat/attachments/upload?token=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action: 'prepare_upload',
        conversationId,
        fileSizeBytes: file.size,
        fileName,
        fileType,
      }),
      signal: signal,
    })

    const prepRawText = await prepRes.text()
    let prepData: any = null
    try {
      prepData = JSON.parse(prepRawText)
    } catch {
      if (prepRes.status === 413) {
        throw new Error('Dung lượng tệp vượt quá hạn mức tải lên của máy chủ hoặc gói cước hiện tại.')
      }
      throw new Error(`Lỗi khởi tạo tải lên (${prepRes.status})`)
    }

    if (!prepRes.ok) {
      if (prepRes.status === 413 && prepData?.suggestedTier) {
        throw new ChatAttachmentLimitError(prepData.error || 'Tệp vượt quá hạn mức của gói hiện tại.', prepData.suggestedTier, prepData.upgradeUrl)
      }
      throw new Error(prepData?.error || `Lỗi chuẩn bị tải lên (${prepRes.status})`)
    }

    const storagePath = prepData.storagePath
    const signedUploadUrl = prepData.signedUploadUrl
    const signedToken = prepData.token

    // B2. Tải blob mã hóa trực tiếp lên Supabase Storage bucket sen-chat-attachments
    setProgress(72)
    setStatusText(`Đang truyền blob mã hóa lên Supabase Storage (${formatBytes(file.size)})...`)

    const targetBucket = prepData.storageBucket || 'sen-chat-attachments'

    let directUploadSuccess = false
    if (signedUploadUrl) {
      try {
        const putRes = await fetch(signedUploadUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/octet-stream',
          },
          body: encryptedFileBlob,
          signal: signal,
        })
        if (putRes.ok) {
          directUploadSuccess = true
        }
      } catch (putErr: any) {
        ensureActive(signal)
        console.warn('[SEN_CHAT_UPLOAD] Lỗi tải qua signed upload URL, thử fallback:', putErr)
      }
    }

    ensureActive(signal)
    if (!directUploadSuccess && signedToken) {
      try {
        const { error: signedErr } = await supabase.storage
          .from(targetBucket)
          .uploadToSignedUrl(storagePath, signedToken, encryptedFileBlob)
        if (!signedErr) {
          directUploadSuccess = true
        }
      } catch {}
    }

    ensureActive(signal)
    if (!directUploadSuccess) {
      // Upload trực tiếp lên Supabase Storage bucket sen-chat-attachments
      let uploadErr: any = null
      const res = await supabase.storage
        .from('sen-chat-attachments')
        .upload(storagePath, encryptedFileBlob, {
          contentType: 'application/octet-stream',
          upsert: true,
        })
      ensureActive(signal)
      if (res.error) {
        uploadErr = res.error
        // Fallback sang bucket chat_attachments nếu cần
        const fallbackRes = await supabase.storage
          .from('chat_attachments')
          .upload(storagePath, encryptedFileBlob, {
            contentType: 'application/octet-stream',
            upsert: true,
          })
        if (!fallbackRes.error) {
          uploadErr = null
          directUploadSuccess = true
        }
      } else {
        directUploadSuccess = true
      }

      if (uploadErr) {
        throw new Error(`Lỗi tải trực tiếp lên kho lưu trữ: ${uploadErr.message}`)
      }
    }

    ensureActive(signal)

    // B3. Xác nhận hoàn tất và lưu siêu dữ liệu vào bảng chat_attachments
    setProgress(90)
    setStatusText('Đang xác nhận siêu dữ liệu tệp đính kèm...')

    const compRes = await fetch(`/api/chat/attachments/upload?token=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action: 'complete_direct_upload',
        conversationId,
        storagePath,
        fileSizeBytes: file.size,
        fileType,
        encryptedFileName: encryptedMetadata.ciphertext,
        encryptedMimeType: encryptedMetadata.iv,
        encryptedThumbnail: null,
        encryptedFileHash: `sha256-${Date.now()}`,
        messageId: null,
      }),
      signal: signal,
    })

    const compRawText = await compRes.text()
    let compData: any = null
    try {
      compData = JSON.parse(compRawText)
    } catch {
      if (compRes.status === 413) {
        throw new Error('Dung lượng tệp vượt quá hạn mức tải lên của máy chủ hoặc gói cước hiện tại.')
      }
      throw new Error(`Lỗi xác nhận tệp (${compRes.status})`)
    }

    if (!compRes.ok) {
      throw new Error(compData?.error || 'Lỗi lưu thông tin tệp đính kèm')
    }

    finalAttachment = compData.attachment
  } else {
    // 4. Chuẩn bị FormData gửi lên API (ảnh <= 4MB qua Google Drive)
    const formData = new FormData()
    formData.append('file', encryptedFileBlob, 'encrypted_blob.bin')
    formData.append('conversationId', conversationId)
    formData.append('fileType', fileType)
    formData.append('fileSizeBytes', String(file.size))
    formData.append('encryptedFileName', encryptedMetadata.ciphertext)
    formData.append('encryptedMimeType', encryptedMetadata.iv)
    formData.append('encryptedFileHash', `sha256-${Date.now()}`)
    formData.append('authToken', token)

    // 5. Gửi lên server với cơ chế thử lại (Retry) và đầy đủ Authorization header + token param
    let response: Response | null = null
    let uploadAttempts = 0
    const maxUploadAttempts = 3
    const uploadUrl = `/api/chat/attachments/upload?token=${encodeURIComponent(token)}`

    while (uploadAttempts < maxUploadAttempts) {
      ensureActive(signal)
      uploadAttempts++
      try {
        response = await fetch(uploadUrl, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
          signal: signal,
        })
        if (response.ok) break
        if (response.status >= 400 && response.status < 500 && response.status !== 408) {
          break
        }
        if (uploadAttempts < maxUploadAttempts) {
          setStatusText(`Máy chủ tạm bận (${response.status}), đang thử lại lần ${uploadAttempts + 1}/${maxUploadAttempts}...`)
          await new Promise((r) => setTimeout(r, 1000 * uploadAttempts))
        }
      } catch (fetchErr: any) {
        if (signal.aborted) throw fetchErr
        if (uploadAttempts >= maxUploadAttempts) throw fetchErr
        setStatusText(`Kết nối gián đoạn, đang thử lại lần ${uploadAttempts + 1}/${maxUploadAttempts}...`)
        await new Promise((r) => setTimeout(r, 1000 * uploadAttempts))
      }
    }

    if (!response) {
      throw new Error('Không thể kết nối đến máy chủ sau 3 lần thử')
    }

    const rawResText = await response.text()
    let resData: any = null
    try {
      resData = JSON.parse(rawResText)
    } catch {
      if (response.status === 413) {
        throw new Error('Dung lượng tệp vượt quá hạn mức tải lên của máy chủ hoặc gói cước hiện tại.')
      }
      if (response.status === 502 || response.status === 504) {
        throw new Error('Máy chủ lưu trữ phản hồi chậm hoặc tạm thời gián đoạn. Vui lòng thử lại.')
      }
      throw new Error(`Máy chủ phản hồi mã ${response.status}. Vui lòng thử lại.`)
    }

    if (!response.ok) {
      if (response.status === 413 && resData?.suggestedTier) {
        throw new ChatAttachmentLimitError(resData.error || 'Tệp vượt quá hạn mức của gói hiện tại.', resData.suggestedTier, resData.upgradeUrl)
      }
      throw new Error(resData?.error || `Lỗi tải lên (${response.status})`)
    }

    finalAttachment = resData.attachment
  }

  ensureActive(signal)
  if (!finalAttachment?.id) throw new Error('Máy chủ chưa xác nhận tệp đã tải lên.')
  onProgress(100, 'Đã mã hóa và tải tệp lên.')
  return {
    ...finalAttachment,
    fileKeyBase64,
    fileName,
    fileSize: file.size,
    mimeType,
    fileType,
  }
}
