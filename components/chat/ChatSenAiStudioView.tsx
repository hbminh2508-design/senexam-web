'use client'

import { SenAiFileControls, SenAiModePicker, useSenAiFiles } from '@/components/chat/SenAiComposerTools'
import type { SenAiMode } from '@/lib/senAiModes'

import React, { useState, useEffect, useRef } from 'react'
import {
  Sparkles,
  Send,
  Loader2,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  MessageSquare,
  Compass,
  Atom,
  BookMarked,
  Lightbulb,
  Copy,
  ChevronDown,
  ChevronLeft,
  Bot,
  User,
  History,
} from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import ChatMessageContent from '@/components/chat/ChatMessageContent'
import { getChatSendKey } from '@/lib/senChatStorage'

interface Session {
  id: string
  title: string
  updated_at: string
}

interface StudioMessage {
  id: string
  role: 'user' | 'model'
  content: string
  created_at?: string
}

const STARTER_PROMPTS = [
  {
    icon: Compass,
    title: 'Toán học 12',
    prompt: 'Hướng dẫn phương pháp tìm cực trị của hàm số bậc ba kèm các ví dụ mẫu.',
  },
  {
    icon: Atom,
    title: 'Vật lý & Hiện tượng',
    prompt: 'Giải thích định luật khúc xạ ánh sáng và ứng dụng trong thực tế đời sống.',
  },
  {
    icon: BookMarked,
    title: 'Ngữ văn & Dàn ý',
    prompt: 'Lập dàn ý phân tích vẻ đẹp thiên nhiên và hình tượng người lính trong bài thơ Tây Tiến.',
  },
  {
    icon: Lightbulb,
    title: 'Tạo đề tự luyện',
    prompt: 'Tạo 4 câu trắc nghiệm đúng/sai môn Hóa học lớp 12 phần Este - Lipit theo ma trận 2026.',
  },
]

export default function ChatSenAiStudioView({
  userId,
  isMobile = false,
  onBack,
}: {
  userId?: string | null
  isMobile?: boolean
  onBack?: () => void
}) {
  const [sessions, setSessions] = useState<Session[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [messages, setMessages] = useState<StudioMessage[]>([])
  const [inputText, setInputText] = useState('')
  const [mode, setMode] = useState<SenAiMode>('rose')
  const attachment = useSenAiFiles()
  const deepThink = mode === 'orchid'
  const [isSending, setIsSending] = useState(false)
  const [loadingSession, setLoadingSession] = useState(false)
  const [showSessionDropdown, setShowSessionDropdown] = useState(false)
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null)
  const [editTitleText, setEditTitleText] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const messageListRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const list = messageListRef.current
    if (!isMobile || !list) return
    const observer = new ResizeObserver(() => {
      if (document.activeElement === inputRef.current) list.scrollTop = list.scrollHeight
    })
    observer.observe(list)
    return () => observer.disconnect()
  }, [isMobile])
  const selectionVersion = useRef(0)
  const sessionListKey = 'senai-studio:' + userId + ':sessions'
  const messagesKey = (id: string) => 'senai-studio:' + userId + ':messages:' + id

  // 1. Tải danh sách phiên trò chuyện từ Supabase & LocalStorage
  useEffect(() => {
    if (!userId) return
    let active = true
    const initialSelection = selectionVersion.current

    const loadSessions = async () => {
      // Đọc từ localStorage cache trước
      try {
        const localCached = localStorage.getItem(sessionListKey)
        if (localCached && active) {
          setSessions(JSON.parse(localCached))
        }
      } catch {}

      // Tải từ Supabase nếu có mạng
      try {
        const { data, error } = await supabase
          .from('senai_studio_sessions')
          .select('id, title, updated_at')
          .eq('user_id', userId)
          .order('updated_at', { ascending: false })

        if (!error && data && active) {
          setSessions(data)
          localStorage.setItem(sessionListKey, JSON.stringify(data))
          if (data.length > 0 && selectionVersion.current === initialSelection) {
            handleSelectSession(data[0].id)
          }
        }
      } catch (err) {
        console.warn('Lỗi tải phiên SenAI Studio:', err)
      }
    }

    loadSessions()

    return () => {
      active = false
      selectionVersion.current += 1
    }
  }, [userId])

  // Đóng dropdown khi nhấp ra ngoài
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowSessionDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Cuộn xuống tin nhắn mới
  useEffect(() => {
    const list = messageListRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages, isSending])

  // Chọn một phiên
  const handleSelectSession = async (sessionId: string) => {
    if (isSending || !userId) return
    const selection = ++selectionVersion.current
    attachment.clear()
    setInputText('')
    setLoadingSession(true)
    setMessages([])
    setActiveSessionId(sessionId)
    setShowSessionDropdown(false)

    // Đọc cache local trước
    try {
      const cached = localStorage.getItem(messagesKey(sessionId))
      if (cached) {
        setMessages(JSON.parse(cached))
      }
    } catch {}

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 6500)
    try {
      const { data, error } = await supabase
        .from('senai_studio_messages')
        .select('*')
        .eq('session_id', sessionId)
        .eq('user_id', userId)
        .order('created_at', { ascending: true })
        .abortSignal(controller.signal)

      if (!error && data && selectionVersion.current === selection) {
        setMessages(data as StudioMessage[])
        localStorage.setItem(messagesKey(sessionId), JSON.stringify(data))
      }
    } catch (err) {
      console.warn('Lỗi tải tin nhắn phiên:', err)
    } finally {
      clearTimeout(timeout)
      if (selectionVersion.current === selection) setLoadingSession(false)
    }
  }

  // Tạo phiên mới
  const handleNewSession = () => {
    if (isSending) return
    selectionVersion.current += 1
    setLoadingSession(false)
    attachment.clear()
    setInputText('')
    setActiveSessionId(null)
    setMessages([])
    setShowSessionDropdown(false)
  }

  // Đổi tên phiên
  const handleSaveRename = async (sessionId: string, newTitle: string) => {
    const trimmed = newTitle.trim()
    if (!trimmed) return
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, title: trimmed, updated_at: new Date().toISOString() } : s))
    )
    setEditingSessionId(null)

    try {
      await supabase.from('senai_studio_sessions').update({ title: trimmed }).eq('id', sessionId)
      const cached = localStorage.getItem(sessionListKey)
      if (cached) {
        const list = JSON.parse(cached)
        const item = list.find((s: any) => s.id === sessionId)
        if (item) item.title = trimmed
        localStorage.setItem(sessionListKey, JSON.stringify(list))
      }
    } catch (e) {
      console.warn('Lỗi đổi tên phiên:', e)
    }
  }

  // Xóa phiên
  const handleDeleteSession = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm('Bạn có chắc chắn muốn xóa phiên trò chuyện này?')) return

    setSessions((prev) => prev.filter((s) => s.id !== sessionId))
    try {
      localStorage.removeItem(messagesKey(sessionId))
      localStorage.setItem(sessionListKey, JSON.stringify(sessions.filter(({ id }) => id !== sessionId)))
      await supabase.from('senai_studio_sessions').delete().eq('id', sessionId)
    } catch {}

    if (activeSessionId === sessionId) {
      handleNewSession()
    }
  }

  // Gửi tin nhắn
  const handleSendMessage = async (textToSend?: string) => {
    const question = (textToSend || inputText).trim()
    if ((!question && !attachment.files.length) || isSending || loadingSession) return
    selectionVersion.current += 1
    const text = question || attachment.files.map((file) => file.name).join(', ')

    setInputText('')
    const tempUserMsg: StudioMessage = {
      id: 'usr_' + Date.now(),
      role: 'user',
      content: text,
      created_at: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, tempUserMsg])
    setIsSending(true)

    try {
      let currentSessionId = activeSessionId

      // 1. Nếu chưa có phiên, tự động tạo mới
      if (!currentSessionId) {
        const title = text.slice(0, 32) + (text.length > 32 ? '...' : '')
        let newSessionObj: Session = {
          id: 'sess_' + Date.now(),
          title,
          updated_at: new Date().toISOString(),
        }

        if (userId) {
          try {
            const { data: created } = await supabase
              .from('senai_studio_sessions')
              .insert({ title, user_id: userId })
              .select('id, title, updated_at')
              .single()
            if (created) newSessionObj = created
          } catch {}
        }

        currentSessionId = newSessionObj.id
        setActiveSessionId(newSessionObj.id)
        setSessions((prev) => [newSessionObj, ...prev])
        localStorage.setItem(sessionListKey, JSON.stringify([newSessionObj, ...sessions]))
      }

      // 2. Lưu tin nhắn người dùng vào Supabase & LocalStorage
      if (userId && currentSessionId) {
        try {
          await supabase.from('senai_studio_messages').insert({
            session_id: currentSessionId,
            user_id: userId,
            role: 'user',
            content: text,
          })
        } catch {}
      }

      // 3. Lấy auth token
      let token: string | null = null
      try {
        const { data: authSession } = await supabase.auth.getSession()
        token = authSession?.session?.access_token || null
      } catch {}

      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (token) headers['Authorization'] = `Bearer ${token}`

      // 4. Gọi API SenAI Chat
      const res = await fetch('/api/senai-chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: question,
          mode,
          attachments: await attachment.encode(),
          history: messages.slice(-12).map(({ role, content }) => ({ role, content })),
        }),
      })

      const data = await res.json()
      if (!res.ok || data.error) throw new Error(data.error || 'SenAI không thể xử lý yêu cầu.')
      const replyContent = data.reply || data.text || 'Xin lỗi, SenAI không thể phản hồi câu hỏi lúc này.'

      const modelMsg: StudioMessage = {
        id: 'model_' + Date.now(),
        role: 'model',
        content: replyContent,
        created_at: new Date().toISOString(),
      }

      setMessages((prev) => {
        const updated = [...prev, modelMsg]
        if (currentSessionId) {
          localStorage.setItem(messagesKey(currentSessionId), JSON.stringify(updated))
        }
        return updated
      })

      // Lưu tin nhắn model vào Supabase
      if (userId && currentSessionId) {
        try {
          await supabase.from('senai_studio_messages').insert({
            session_id: currentSessionId,
            user_id: userId,
            role: 'model',
            content: replyContent,
          })
        } catch {}
      }

      // Đồng bộ hạn mức quota toàn trang web
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('senai-quota-updated', { detail: data }))
      }
    } catch (err: any) {
      console.warn('Lỗi gọi SenAI:', err)
      const errReply: StudioMessage = {
        id: 'err_' + Date.now(),
        role: 'model',
        content: `⚠️ Lỗi kết nối SenAI: ${err?.message || 'Vui lòng kiểm tra lại đường truyền mạng.'}`,
      }
      setMessages((prev) => [...prev, errReply])
    } finally {
      setIsSending(false)
    }
  }

  const handleCopyMessage = async (msgId: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content)
      setCopiedId(msgId)
      setTimeout(() => setCopiedId(null), 2000)
    } catch {}
  }

  const activeSession = sessions.find((s) => s.id === activeSessionId)
  const sendKey = getChatSendKey()

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* 1. Header & Thanh chọn các phiên trò chuyện */}
      <div onClickCapture={() => { if (isMobile) inputRef.current?.blur() }}
        className={`z-20 flex shrink-0 items-center gap-1 border-b border-slate-200/80 bg-white/80 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 ${isMobile ? 'px-1.5 py-1' : 'px-4 py-3'}`}>
        {onBack && <button type="button" onClick={onBack} aria-label="Quay lại danh sách hội thoại"
          className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-600 dark:text-slate-300">
          <ChevronLeft className="size-6" />
        </button>}
        <div className={`flex min-w-0 flex-1 items-center gap-2 ${isMobile ? '' : 'relative'}`} ref={dropdownRef}>
          <div className={`h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white shadow-md shadow-emerald-500/20 ${isMobile ? 'hidden min-[400px]:flex' : 'flex'}`}>
            <Sparkles className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <button
              type="button"
              onClick={() => setShowSessionDropdown((prev) => !prev)}
              className={`flex w-full items-center gap-1 text-left text-xs font-bold text-slate-800 transition hover:text-emerald-600 sm:text-sm dark:text-slate-100 dark:hover:text-emerald-400 ${isMobile ? 'min-h-11' : ''}`}
            >
              <span className="min-w-0">
                {isMobile && <span className="block truncate">SenAI Studio</span>}
                <span className={`block truncate ${isMobile ? 'text-[11px] font-medium text-slate-500 dark:text-slate-400' : 'max-w-[280px]'}`}>
                  {activeSession ? activeSession.title : 'Phiên trò chuyện mới'}
                </span>
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
            {!isMobile && <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-medium">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>SenAI Studio · Lưu trữ vĩnh viễn</span>
            </div>}
          </div>

          {/* Dropdown danh sách các phiên */}
          {showSessionDropdown && (
            <div className={`absolute top-full z-50 mt-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-slate-800 dark:bg-slate-900 ${isMobile ? 'inset-x-2' : 'left-0 w-72 sm:w-80'}`}>
              <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Lịch sử phiên chat ({sessions.length})
                </span>
                <button
                  type="button"
                  onClick={handleNewSession}
                  className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
                >
                  <Plus className="h-3 w-3" /> Tạo mới
                </button>
              </div>

              <div className="max-h-64 overflow-y-auto py-1 space-y-1">
                {sessions.length === 0 ? (
                  <p className="p-3 text-center text-xs text-slate-400">Chưa có phiên lưu trữ nào</p>
                ) : (
                  sessions.map((sess) => {
                    const isActive = sess.id === activeSessionId
                    const isEditing = sess.id === editingSessionId

                    return (
                      <div
                        key={sess.id}
                        onClick={() => !isEditing && handleSelectSession(sess.id)}
                        className={`group flex items-center justify-between rounded-xl px-2.5 py-2 text-xs transition cursor-pointer ${
                          isActive
                            ? 'bg-emerald-50 font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        {isEditing ? (
                          <div
                            className="flex items-center gap-1 flex-1 mr-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="text"
                              value={editTitleText}
                              onChange={(e) => setEditTitleText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveRename(sess.id, editTitleText)
                                if (e.key === 'Escape') setEditingSessionId(null)
                              }}
                              autoFocus
                              className="w-full rounded px-1.5 py-0.5 text-xs bg-white dark:bg-slate-800 border border-emerald-500 text-slate-900 dark:text-white outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveRename(sess.id, editTitleText)}
                              className="p-1 text-emerald-600 hover:text-emerald-700"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingSessionId(null)}
                              className="p-1 text-slate-400 hover:text-slate-600"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="truncate flex-1 pr-2">{sess.title}</span>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition shrink-0">
                              <button
                                type="button"
                                title="Đổi tên"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setEditingSessionId(sess.id)
                                  setEditTitleText(sess.title)
                                }}
                                className="p-1 rounded text-slate-400 hover:text-emerald-600"
                              >
                                <Edit2 className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                title="Xóa phiên"
                                onClick={(e) => handleDeleteSession(sess.id, e)}
                                className="p-1 rounded text-slate-400 hover:text-rose-600"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Nút Tạo Phiên Mới & Công tắc DeepThink */}
        <div className={`flex shrink-0 items-center ${isMobile ? 'gap-1' : 'gap-2'}`}>
          <SenAiModePicker mode={mode} onChange={setMode} disabled={isSending} compact={isMobile} />

          <button
            type="button"
            onClick={handleNewSession}
            aria-label="Tạo phiên mới"
            className={`flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-500 ${isMobile ? 'size-11' : 'px-3 py-1.5'}`}
          >
            <Plus className="h-3.5 w-3.5" />
            {!isMobile && <span className="hidden sm:inline">Phiên mới</span>}
          </button>
        </div>
      </div>

      {/* 2. Khung hiển thị tin nhắn hoặc Starter Prompts */}
      <div ref={messageListRef} onClickCapture={() => { if (isMobile) inputRef.current?.blur() }}
        className={`min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain ${isMobile ? 'p-2.5' : 'p-4 sm:p-6'}`}>
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center max-w-2xl mx-auto py-8 text-center space-y-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shadow-lg">
              <Sparkles className="h-8 w-8 animate-pulse" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                SenAI Studio trong Sen Chat
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                Trợ lý thông minh hỗ trợ giải bài tập, phân tích cấu trúc đề thi 2026, vẽ sơ đồ và nghiên cứu học tập chuyên sâu.
              </p>
            </div>

            {/* Thẻ gợi ý Starter Prompts */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full text-left pt-2">
              {STARTER_PROMPTS.map((p, idx) => {
                const Icon = p.icon
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSendMessage(p.prompt)}
                    className="flex flex-col gap-1 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs transition hover:border-emerald-500 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500 text-left"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <Icon className="h-4 w-4" />
                      <span>{p.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {p.prompt}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user'

            return (
              <div
                key={msg.id}
                className={`flex ${isMobile ? 'gap-2' : 'gap-3'} ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 text-white shadow-xs">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`group relative min-w-0 [overflow-wrap:anywhere] rounded-2xl shadow-xs ${isMobile ? 'max-w-[89%] px-3 py-2.5' : 'max-w-[85%] p-4 sm:max-w-[75%]'} ${
                    isUser
                      ? 'bg-emerald-600 text-white rounded-br-xs'
                      : 'bg-white border border-slate-200/80 text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 rounded-bl-xs'
                  }`}
                >
                  <ChatMessageContent content={msg.content} isSenAi={!isUser} isMe={isUser} />

                  {!isUser && (
                    <div className={`mt-2 flex items-center justify-end gap-1 border-t border-slate-100 pt-1 transition dark:border-slate-800 ${isMobile ? '' : 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100'}`}>
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg.id, msg.content)}
                        className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-emerald-500 transition px-2 py-0.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-500" />
                            <span>Đã sao chép</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Sao chép</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {isUser && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            )
          })
        )}

        {isSending && (
          <div className="flex gap-3 justify-start items-center">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 text-white">
              <Bot className="h-4 w-4 animate-spin" />
            </div>
            <div className="rounded-2xl bg-white p-3 border border-slate-200/80 text-xs text-slate-500 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400 flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
              <span>{deepThink ? 'SenAI đang suy nghĩ sâu và phân tích bài toán...' : 'SenAI đang soạn câu trả lời...'}</span>
            </div>
          </div>
        )}

      </div>

      {/* 3. Khung nhập liệu tin nhắn */}
      <div className={`z-10 shrink-0 border-t border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 ${isMobile ? 'p-2' : 'p-3 sm:p-4'}`}>
        <SenAiFileControls state={attachment} disabled={isSending} />
        <form
          onPaste={(event) => { if (!isSending) attachment.paste(event) }}
          onSubmit={(e) => {
            e.preventDefault()
            if (isMobile) inputRef.current?.focus({ preventScroll: true })
            handleSendMessage()
          }}
          className="flex items-center gap-2 max-w-4xl mx-auto"
        >
          <div className="relative min-w-0 flex-1">
            <input
              ref={inputRef}
              type="text"
              aria-label="Câu hỏi cho SenAI"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  if (sendKey === 'enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSendMessage()
                  } else if (sendKey === 'shift_enter' && e.shiftKey) {
                    e.preventDefault()
                    handleSendMessage()
                  }
                }
              }}
              placeholder={
                isMobile ? 'Hỏi SenAI…' : deepThink
                  ? 'Hỏi SenAI với tư duy phân tích sâu (Toán, Lý, Hóa, Văn)...'
                  : 'Nhập câu hỏi học tập, bài thi hoặc công thức Toán học...'
              }
              className={`w-full select-text rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500 ${isMobile ? 'text-base' : 'text-sm'}`}
            />
          </div>

          <button
            type="submit"
            aria-label="Gửi câu hỏi"
            onMouseDown={(event) => { if (isMobile) event.preventDefault() }}
            disabled={(!inputText.trim() && !attachment.files.length) || isSending || loadingSession}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/30 hover:bg-emerald-500 disabled:opacity-40 transition"
          >
            {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
          </button>
        </form>
      </div>
    </div>
  )
}
