'use client'

import { useEffect, useState } from 'react'
import { AlertCircle, FileText, Image, X } from 'lucide-react'
import { isRestrictedInlineFile } from '@/lib/chatLimits'
import type { SenChatAttachmentJob } from '@/lib/useSenChatAttachmentQueue'

export default function ChatMobileAttachmentStatus({ job, online, onCancel, onRetry }: {
  job: SenChatAttachmentJob
  online: boolean
  onCancel: () => void
  onRetry: () => void
}) {
  const { file, status, progress, error, retryable } = job
  const isImage = file.type.startsWith('image/') && !isRestrictedInlineFile(file.name, file.type)
  const [preview, setPreview] = useState<string>()
  useEffect(() => {
    if (!isImage) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file, isImage])

  const label = status === 'failed' ? error : status === 'queued'
    ? (online ? 'Đang chờ gửi' : 'Chờ kết nối') : progress < 60 ? 'Đang mã hóa…' : 'Đang tải lên…'
  const Icon = status === 'failed' ? AlertCircle : isImage ? Image : FileText
  return (
    <div className="ml-auto flex w-fit max-w-[90%] items-start gap-2 rounded-2xl border border-sky-200 bg-white p-2 text-slate-900 shadow-xs motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 dark:border-sky-900 dark:bg-slate-800 dark:text-slate-100">
      <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-sky-50 text-sky-700 dark:bg-slate-700 dark:text-sky-200">
        <Icon className="size-4" />
        {preview && status !== 'failed' && <img src={preview} alt="" className="absolute inset-0 size-full object-cover"
          onError={(event) => { event.currentTarget.hidden = true }} />}
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold">{file.name}</p>
        <p role="status" className={`[overflow-wrap:anywhere] text-[11px] ${status === 'failed' ? 'text-rose-700 dark:text-rose-300' : 'text-slate-600 dark:text-slate-300'}`}>{label}</p>
        {status === 'uploading' && <progress aria-label="Tiến độ tải tệp" value={progress} max={100} className="block h-1.5 w-full min-w-20 accent-sky-600" />}
        {status === 'failed' && retryable && <button type="button" onClick={onRetry} className="mt-0.5 text-xs font-semibold text-sky-700 underline dark:text-sky-200">Thử lại</button>}
      </div>
      <button type="button" aria-label={status === 'failed' ? 'Bỏ tệp lỗi' : 'Hủy gửi tệp'} onClick={onCancel}
        className="grid size-8 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">
        <X className="size-4" />
      </button>
    </div>
  )
}
