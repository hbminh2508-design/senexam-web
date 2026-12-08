'use client'

import { useEffect, useRef, useState } from 'react'
import { getSenChatAccount } from './senChatAccount.mjs'
import { deliverLocalMessage, getChatConversation } from './senChatInbox'
import { isUserBlocked, saveLocalMessage, type SenChatMessage, type SenChatUser } from './senChatStorage'
import { ChatAttachmentLimitError, uploadChatAttachment } from './senChatAttachmentUpload'

type Job = {
  id: string
  file: File
  conversationId: string
  sender: Pick<SenChatUser, 'id' | 'name'>
  replyTo?: SenChatMessage['replyTo']
  status: 'queued' | 'uploading' | 'failed'
  progress: number
  error?: string
  retryable?: boolean
}

export function useSenChatAttachmentQueue(userId: string | undefined, userPlanTier: string | null, isOnline: boolean) {
  const [jobs, setJobs] = useState<Job[]>([])
  const active = useRef<{ id: string; controller: AbortController } | null>(null)

  useEffect(() => () => {
    const prev = active.current
    active.current = null
    prev?.controller.abort()
    if (prev?.id) {
      setJobs((current) => current.filter((item) => item.id !== prev.id))
    }
  }, [userId])

  useEffect(() => {
    if (!userId || !isOnline || !navigator.onLine || active.current) return
    const job = jobs.find((item) => item.status === 'queued' && item.sender.id === userId)
    if (!job) return

    const request = { id: job.id, controller: new AbortController() }
    active.current = request
    const { signal } = request.controller
    const update = (change: Partial<Job>) => {
      if (active.current !== request) return
      setJobs((current) => current.map((item) => item.id === job.id ? { ...item, ...change } : item))
    }
    const resolveConversation = () => {
      if (getSenChatAccount() !== job.sender.id) throw new Error('Tài khoản Sen Chat đã thay đổi.')
      const conversation = getChatConversation(job.conversationId)
      if (!conversation || (!conversation.isGroup && isUserBlocked(conversation.partnerId))) {
        throw new Error('Bạn không thể gửi tệp vào cuộc trò chuyện này.')
      }
      return conversation
    }
    update({ status: 'uploading', progress: 0, error: undefined })

    void (async () => {
      try {
        resolveConversation()
        const attachment = await uploadChatAttachment({
          file: job.file,
          conversationId: job.conversationId,
          userPlanTier,
          expectedUserId: job.sender.id,
          signal,
          onProgress: (progress) => update({ progress }),
        })
        if (signal.aborted || active.current !== request) return
        const conversation = resolveConversation()
        const message: SenChatMessage = {
          id: job.id,
          conversationId: job.conversationId,
          senderId: job.sender.id,
          senderName: job.sender.name,
          receiverId: conversation.partnerId,
          content: attachment.fileName,
          type: attachment.fileType === 'image' ? 'image' : 'file',
          attachmentId: attachment.id,
          driveFileId: attachment.driveFileId,
          storageProvider: attachment.storageProvider,
          storagePath: attachment.storagePath,
          fileKeyBase64: attachment.fileKeyBase64,
          attachmentName: attachment.fileName,
          attachmentSize: attachment.fileSize,
          mimeType: attachment.mimeType,
          expiresAt: attachment.expiresAt,
          replyTo: job.replyTo,
          createdAt: new Date().toISOString(),
          status: 'sending',
        }
        saveLocalMessage(conversation.id, message)
        window.dispatchEvent(new CustomEvent('sen-chat-update', { detail: conversation.id }))
        setJobs((current) => current.filter((item) => item.id !== job.id))
        if (navigator.onLine) void deliverLocalMessage(message, conversation).catch(() => {})
      } catch (error) {
        if (signal.aborted) return
        if (!navigator.onLine) {
          update({ status: 'queued', progress: 0 })
        } else {
          update({
            status: 'failed',
            error: error instanceof Error ? error.message : 'Không thể gửi tệp.',
            retryable: job.file.size > 0 && !(error instanceof ChatAttachmentLimitError),
          })
        }
      } finally {
        if (active.current === request) {
          active.current = null
        }
        if (signal.aborted) {
          setJobs((current) => current.filter((item) => item.id !== job.id))
        }
      }
    })()
  }, [isOnline, jobs, userId, userPlanTier])

  const enqueue = (files: File[], conversationId: string, sender: Job['sender'], replyTo?: Job['replyTo']) => {
    if (!files.length || getSenChatAccount() !== sender.id) return false
    const next = files.map((file): Job => ({
      id: crypto.randomUUID(), file, conversationId, sender, replyTo, status: 'queued', progress: 0,
    }))
    setJobs((current) => [...current, ...next])
    return true
  }

  const cancel = (id: string) => {
    if (active.current?.id === id) active.current.controller.abort()
    setJobs((current) => current.filter((item) => item.id !== id))
  }

  const retry = (id: string) => {
    setJobs((current) => current.map((item) =>
      item.id === id && item.status === 'failed' && item.retryable
        ? { ...item, status: 'queued', progress: 0, error: undefined }
        : item,
    ))
  }

  return { jobs: jobs.filter((item) => item.sender.id === userId), enqueue, cancel, retry }
}

export type SenChatAttachmentJob = ReturnType<typeof useSenChatAttachmentQueue>['jobs'][number]
