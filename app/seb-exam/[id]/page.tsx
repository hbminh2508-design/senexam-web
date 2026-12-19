'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ShieldAlert,
  ShieldCheck,
  Download,
  RefreshCw,
  ArrowLeft,
  Monitor,
  Smartphone,
  Laptop,
  ExternalLink,
  AlertTriangle,
  Eye,
  Lock,
} from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import { ensureStudentProfile } from '@/lib/ensureProfile'
import SebLogo from '@/components/SebLogo'
import SebProctorCamera from '@/app/components/SebProctorCamera'
import ModernLoading from '@/app/components/ModernLoading'
import NewExamRoom, { type NewExamRoomSubmitPayload } from '@/app/components/NewExamRoom'

function detectSebEnvironment() {
  if (typeof window === 'undefined') {
    return { isInsideSeb: false, browserName: 'Trình duyệt' }
  }
  const ua = navigator.userAgent || ''
  const isInsideSeb = /SEB|SafeExamBrowser/i.test(ua)
  let browserName = 'Trình duyệt web'
  if (/Edg\//i.test(ua)) browserName = 'Microsoft Edge'
  else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) browserName = 'Opera'
  else if (/Firefox\//i.test(ua)) browserName = 'Mozilla Firefox'
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browserName = 'Google Chrome'
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browserName = 'Safari'
  return { isInsideSeb, browserName }
}

export default function SebExamRoomPage() {
  const params = useParams()
  const router = useRouter()
  const examId = (params?.id as string) || ''

  const [bootLoading, setBootLoading] = useState(true)
  const [authError, setAuthError] = useState('')
  const [isInsideSeb, setIsInsideSeb] = useState(false)
  const [browserName, setBrowserName] = useState('Trình duyệt web')
  const [adminBypassSeb, setAdminBypassSeb] = useState(false)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [userProfile, setUserProfile] = useState<any>(null)
  const [userRole, setUserRole] = useState('student')
  const [examPreviewMeta, setExamPreviewMeta] = useState<any>(null)
  const [examStarted, setExamStarted] = useState(false)
  const [noCameraDetected, setNoCameraDetected] = useState(false)
  const [autoLoginCode, setAutoLoginCode] = useState<string>('')

  const tabSwitchesRef = useRef(0)
  const blurCountRef = useRef(0)

  // Force light mode across SEB branding
  useEffect(() => {
    document.documentElement.classList.remove('dark')
    const env = detectSebEnvironment()
    setIsInsideSeb(env.isInsideSeb)
    setBrowserName(env.browserName)
  }, [])

  // Handle SEB auto-login (?auto_code= / ?code= / ?token=) and auth session
  useEffect(() => {
    let active = true

    const bootstrap = async () => {
      try {
        const url = new URL(window.location.href)
        const autoCode =
          url.searchParams.get('auto_code') ||
          url.searchParams.get('code') ||
          url.searchParams.get('token') ||
          ''

        if (autoCode) {
          setAutoLoginCode(autoCode)
          const verifyRes = await fetch('/api/seb/exam-access', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'verify_and_login',
              code: autoCode,
              examId,
            }),
          })
          const verifyData = await verifyRes.json().catch(() => null)
          if (verifyRes.ok && verifyData?.tokenHash) {
            const { error: otpErr } = await supabase.auth.verifyOtp({
              token_hash: verifyData.tokenHash,
              type: 'magiclink',
            })
            if (otpErr) {
              console.warn('[SEB] Magiclink OTP verify failed:', otpErr.message)
            }
          } else if (verifyData?.error) {
            if (active) setAuthError(verifyData.error)
          }
          // Strip sensitive query params after consumption
          url.searchParams.delete('auto_code')
          url.searchParams.delete('code')
          url.searchParams.delete('token')
          window.history.replaceState(null, '', url.pathname + url.search)
        }

        const { data: authData } = await supabase.auth.getUser()
        const user = authData?.user
        if (!active) return
        if (!user) {
          router.replace(`/seb-login?returnUrl=${encodeURIComponent(`/seb-exam/${examId}`)}`)
          return
        }

        setCurrentUser(user)
        await ensureStudentProfile(user.id)

        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle()

        if (!active) return
        setUserProfile(profile)
        const role =
          profile?.role ||
          (user.email?.toLowerCase() === 'hoangbinhminh2508@gmail.com' ? 'admin' : 'student')
        setUserRole(role)

        const { data: examMeta } = await supabase
          .from('exams')
          .select('id, title, exam_type, duration, require_seb, require_proctoring, part_instructions, exam_structure')
          .eq('id', examId)
          .maybeSingle()
        if (active && examMeta) {
          setExamPreviewMeta(examMeta)
        }
      } catch (err: any) {
        if (active) setAuthError(err?.message || 'Không thể khởi tạo phiên thi SEB.')
      } finally {
        if (active) setBootLoading(false)
      }
    }

    void bootstrap()
    return () => {
      active = false
    }
  }, [examId, router])

  // Silent anti-cheat monitoring (tab switch, window blur, context menu)
  useEffect(() => {
    if (!examStarted) return

    const handleVisibilityChange = () => {
      if (document.hidden) {
        tabSwitchesRef.current += 1
      }
    }
    const handleBlur = () => {
      blurCountRef.current += 1
    }
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault()
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('blur', handleBlur)
    document.addEventListener('contextmenu', handleContextMenu)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('blur', handleBlur)
      document.removeEventListener('contextmenu', handleContextMenu)
    }
  }, [examStarted])

  const handleStartExam = useCallback(
    async (loadedExam: any) => {
      setExamStarted(true)
      setExamPreviewMeta(loadedExam)
      tabSwitchesRef.current = 0
      blurCountRef.current = 0

      // Enforce single active device session for SEB exam
      try {
        const { data: sessionData } = await supabase.auth.getSession()
        const token = sessionData.session?.access_token
        const deviceId =
          typeof localStorage !== 'undefined'
            ? localStorage.getItem('fepn_device_id') || localStorage.getItem('senexam_device_id') || 'seb-client'
            : 'seb-client'
        await fetch('/api/seb/exam-access', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            action: 'enter_exam_and_terminate_others',
            examId: loadedExam?.id || examId,
            deviceId,
          }),
        })
      } catch (e) {
        console.warn('[SEB] Session enforcement warning:', e)
      }
    },
    [examId]
  )

  const handleSebSubmit = useCallback(
    async (payload: NewExamRoomSubmitPayload) => {
      const { data: sessionData } = await supabase.auth.getSession()
      const token = sessionData.session?.access_token
      const response = await fetch('/api/exams/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          examId: payload.exam.id,
          userId: currentUser?.id,
          answers: payload.submissionAnswers,
          timeSpent: payload.timeSpentSeconds,
          startedAt: payload.startedAt,
          tabSwitches: tabSwitchesRef.current,
          blurCount: blurCountRef.current,
          idempotencyKey: `${currentUser?.id || 'u'}_${payload.exam.id}_${payload.startedAt}`,
        }),
      })

      const data = await response.json().catch(() => null)
      if (!response.ok || !data?.success) {
        throw new Error(data?.error || 'Không thể nộp bài thi lên máy chủ SEB.')
      }

      return {
        submissionId: data.submissionId || '',
        score: typeof data.score === 'number' ? data.score : payload.score,
      }
    },
    [currentUser?.id]
  )

  if (bootLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDF6EC]">
        <ModernLoading text="Đang xác thực phiên thi Safe Exam Browser..." />
      </div>
    )
  }

  const requiresSebLock = examPreviewMeta?.require_seb !== false
  const isAdminOrCollab = userRole === 'admin' || userRole === 'collab'
  const showSebGate = requiresSebLock && !isInsideSeb && !adminBypassSeb

  if (showSebGate) {
    const host = typeof window !== 'undefined' ? window.location.host : 'senexam.me'
    const autoParam = autoLoginCode ? `?auto_code=${encodeURIComponent(autoLoginCode)}` : ''
    const sebsUrl = `sebs://${host}/seb-exam/${examId}${autoParam}`
    const configDownloadUrl = `/api/seb/config?examId=${encodeURIComponent(examId)}${
      autoLoginCode ? `&code=${encodeURIComponent(autoLoginCode)}` : ''
    }&download=1`

    return (
      <main className="min-h-screen bg-[#FDF6EC] text-slate-900 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-2xl rounded-[32px] border border-black/10 bg-white/95 p-6 sm:p-9 shadow-2xl space-y-6">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <SebLogo size={38} />
            <Link
              href="/seb-dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Về danh sách đề
            </Link>
          </div>

          <div className="flex items-start gap-4 rounded-2xl border border-rose-200 bg-rose-50/80 p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-500 text-white shadow">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h1 className="text-base sm:text-lg font-black text-rose-900">
                Yêu cầu mở bài thi bằng Safe Exam Browser (SEB)
              </h1>
              <p className="text-xs text-rose-800/90 leading-relaxed">
                Hệ thống phát hiện bạn đang truy cập bằng <strong>{browserName}</strong>. Đề thi{' '}
                <strong>{examPreviewMeta?.title || 'này'}</strong> yêu cầu môi trường trình duyệt bảo mật SEB để ngăn chặn gian lận và bảo vệ tính công bằng.
              </p>
            </div>
          </div>

          {authError && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={sebsUrl}
              className="flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3.5 text-xs font-black uppercase tracking-wider shadow-lg transition"
            >
              <ExternalLink className="h-4 w-4" /> Mở bằng SEB ngay
            </a>
            <a
              href={configDownloadUrl}
              className="flex items-center justify-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 px-5 py-3.5 text-xs font-black uppercase tracking-wider transition"
            >
              <Download className="h-4 w-4" /> Tải cấu hình .seb
            </a>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <p className="text-xs font-black text-slate-800 uppercase tracking-wider">
              Chưa cài Safe Exam Browser?
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <a
                href="https://safeexambrowser.org/download_en.html#Windows"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:border-indigo-300 transition"
              >
                <Monitor className="h-4 w-4 text-sky-600" /> Windows
              </a>
              <a
                href="https://safeexambrowser.org/download_en.html#macOS"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:border-indigo-300 transition"
              >
                <Laptop className="h-4 w-4 text-slate-700" /> macOS
              </a>
              <a
                href="https://apps.apple.com/app/safeexambrowser/id1155002964"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:border-indigo-300 transition"
              >
                <Smartphone className="h-4 w-4 text-emerald-600" /> iOS / iPadOS
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Kiểm tra lại
            </button>

            {isAdminOrCollab && (
              <button
                type="button"
                onClick={() => setAdminBypassSeb(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 text-xs font-black transition shadow"
              >
                <Eye className="h-3.5 w-3.5" /> Bỏ qua SEB (Admin xem trước)
              </button>
            )}
          </div>
        </div>
      </main>
    )
  }

  const sectionInstructions = Array.isArray(examPreviewMeta?.exam_structure)
    ? examPreviewMeta.exam_structure.filter((sec: any) => sec?.instructions || sec?.instructionImage)
    : []

  const lobbyExtra = (
    <div className="mt-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-sky-200 bg-sky-50/80 px-4 py-3 text-xs text-sky-900">
        <ShieldCheck className="h-4 w-4 text-sky-600 shrink-0" />
        <span>
          <strong>Chế độ thi bảo mật SEB:</strong> Hệ thống tự động giám sát chuyển tab, thoát cửa sổ và kích hoạt camera giám thị (nếu được yêu cầu) hoàn toàn âm thầm để giữ sự tập trung khi làm bài.
        </span>
      </div>

      {sectionInstructions.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
          <p className="text-xs font-black text-slate-800 uppercase tracking-wider">
            Hướng dẫn từng phần từ giám thị
          </p>
          {sectionInstructions.map((sec: any, idx: number) => (
            <div key={sec.id || idx} className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
              <p className="font-bold text-slate-900">{sec.name || `Phần ${idx + 1}`}</p>
              {sec.instructions && <p className="leading-relaxed whitespace-pre-wrap">{sec.instructions}</p>}
              {sec.instructionImage && (
                <img
                  src={sec.instructionImage}
                  alt={`Hướng dẫn ${sec.name || `Phần ${idx + 1}`}`}
                  className="max-h-56 rounded-lg border border-slate-200 object-contain"
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )

  return (
    <NewExamRoom
      examId={examId}
      mode="seb"
      userRole={userRole}
      allowStudyMode={false}
      disablePdfFallback={true}
      hideVipPaywall={true}
      forceLightMode={true}
      returnUrl="/seb-dashboard"
      historyUrl="/seb-profile"
      draftKeyPrefix="seb_draft_"
      reviewUrlBuilder={(submissionId) => `/seb-reviews/${submissionId}`}
      onExamLoaded={(loaded) => setExamPreviewMeta(loaded)}
      onStartExam={handleStartExam}
      onSubmitOverride={handleSebSubmit}
      lobbyExtra={lobbyExtra}
      lobbyRequireCheckbox={true}
      lobbyCheckboxLabel="Tôi cam kết tự làm bài trung thực, tuân thủ đầy đủ quy chế thi Safe Exam Browser và đồng ý để hệ thống ghi nhận dữ liệu giám sát trong suốt quá trình làm bài."
      brandingBadge={
        <div className="hidden sm:flex items-center gap-1.5 rounded-xl bg-sky-50 border border-sky-200 px-2.5 py-1.5 text-[10px] font-black text-sky-700 uppercase tracking-wider shrink-0">
          <Lock className="h-3 w-3" /> SEB
        </div>
      }
      headerExtra={
        noCameraDetected ? (
          <span
            title="Thiết bị không phát hiện camera — đã báo cáo âm thầm tới giám thị"
            className="hidden sm:inline-flex items-center gap-1 rounded-xl bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[10px] font-bold text-amber-700"
          >
            <AlertTriangle className="h-3.5 w-3.5" /> Không có Camera
          </span>
        ) : undefined
      }
      proctoringSlot={
        examStarted && currentUser ? (
          <SebProctorCamera
            examId={examId}
            currentUser={currentUser}
            examTitle={examPreviewMeta?.title}
            userInfo={{
              fullName: userProfile?.full_name || currentUser.user_metadata?.full_name || '',
              email: currentUser.email || '',
              phone: userProfile?.phone || userProfile?.phone_number || '',
              className: userProfile?.class_name || userProfile?.grade || '',
              school: userProfile?.school || '',
              province: userProfile?.province || '',
              subject: Array.isArray(examPreviewMeta?.subjects)
                ? examPreviewMeta.subjects.join(', ')
                : examPreviewMeta?.subject || '',
            }}
            onNoCamera={() => setNoCameraDetected(true)}
          />
        ) : null
      }
    />
  )
}
