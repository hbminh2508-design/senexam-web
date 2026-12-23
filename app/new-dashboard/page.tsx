'use client'

import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Baloo_2, Nunito } from 'next/font/google'
import { useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentType, type ReactNode } from 'react'
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Calendar,
  Compass,
  CreditCard,
  Crown,
  Flame,
  FlaskConical,
  Gauge,
  HelpCircle,
  Loader2,
  LogOut,
  MapPin,
  MessageCircle,
  MessageSquare,
  Moon,
  Rocket,
  School,
  Settings,
  Sparkles,
  Star,
  Sun,
  TrendingUp,
  User,
  Video,
  Zap,
  Gift,
  ShieldCheck,
  GraduationCap,
  Box,
  Brain,
  Check,
  Copy,
  X,
} from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import { ensureStudentProfile } from '@/lib/ensureProfile'
import { getModernThemeVars } from '@/app/components/modernTheme'
import ModernLoading from '@/app/components/ModernLoading'
import { useNewUiPrefs } from '@/app/components/useNewUiPrefs'
import { linkWithGoogle } from '@/lib/authHelper'
import dynamic from 'next/dynamic'
import { processAutoRenew } from '@/lib/autoRenewService'
import { isEcoModeActive, setEcoModeActive } from '@/app/components/MobileBatteryManager'
import { getPlanTierName, getTotalSenaiDailyLimit } from '@/lib/vipMembership'
import { getEffectiveSenaiTier, SENAI_TIER_LABEL, SENAI_TIER_DAILY_LIMIT } from '@/lib/senaiTiers'
import ExamVersionButton from '@/app/components/ExamVersionButton'
import { APP_VERSION } from '@/lib/version'
import { isVerifiedVnuUser } from '@/lib/portalUtils'

const SecurePasswordChangeCard = dynamic(
  () => import('@/app/components/SecurePasswordChangeCard'),
  {
    loading: () => <div className="min-h-[76px] rounded-[26px] border border-black/10 dark:border-white/10 bg-white/80 dark:bg-slate-900/80" />,
    ssr: false,
  }
)

const DashboardSenAiStudio = dynamic(
  () => import('@/app/components/DashboardSenAiStudio'),
  {
    loading: () => (
      <div className="p-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin text-pink-500" /> Đang tải SenAI Studio...
      </div>
    ),
    ssr: false,
  }
)

const DailyStreakModal = dynamic(
  () => import('@/app/components/DailyStreakModal'),
  { ssr: false }
)

const ProfileCompletionModal = dynamic(
  () => import('@/app/components/ProfileCompletionModal'),
  { ssr: false }
)

const headingFont = Baloo_2({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-newdash-heading',
  display: 'swap',
  preload: false,
  fallback: ['system-ui', 'sans-serif'],
})
const bodyFont = Nunito({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-newdash-body',
  display: 'swap',
  preload: false,
  fallback: ['system-ui', 'sans-serif'],
})

export type ActionCategory = 'all' | 'study' | 'math_exam' | 'senai' | 'community'

export const ACTION_CATEGORIES: { key: ActionCategory; label: string; icon: string }[] = [
  { key: 'all', label: 'Tất cả tính năng', icon: '⚡' },
  { key: 'study', label: 'Học tập & Luyện thi', icon: '📚' },
  { key: 'math_exam', label: 'Toán học & Khảo thí', icon: '📐' },
  { key: 'senai', label: 'SenAI & Quota', icon: '🤖' },
  { key: 'community', label: 'Cộng đồng & Tiện ích', icon: '🌐' },
]

type QuickAction = {
  key: string
  title: string
  subtitle?: string
  description: string
  href: string
  tone: string
  badge?: string
  ctaLabel?: string
  icon: ComponentType<{ className?: string }>
  category: 'study' | 'math_exam' | 'senai' | 'community'
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    key: 'vnu-portal',
    title: 'VNU Portal',
    subtitle: 'VNU Learning Portal',
    description: 'Không gian học tập, tài liệu, bài kiểm tra và tiện ích dành cho sinh viên Đại học Quốc gia Hà Nội.',
    href: '/portal',
    tone: 'from-[#14532D] via-[#166534] to-[#15803D]',
    badge: 'ĐHQGHN',
    ctaLabel: 'Truy cập',
    icon: GraduationCap,
    category: 'study',
  },
  {
    key: 'dhqghn-dashboard',
    title: 'Tài liệu ĐHQGHN',
    subtitle: 'VNU Learning Hub',
    description: 'Kho tài liệu học tập, lý thuyết trọng tâm, ngân hàng câu hỏi và đề thi tham khảo dành cho sinh viên ĐHQGHN.',
    href: '/dhqghn-dashboard',
    tone: 'from-[#2563EB] via-[#0EA5E9] to-[#06B6D4]',
    badge: 'ĐHQGHN',
    ctaLabel: 'Truy cập',
    icon: GraduationCap,
    category: 'study',
  },
  {
    key: 'new-sen-ground',
    title: 'Tạo đề, Khảo thí và Lịch sử làm bài',
    description: 'Hợp nhất toàn diện: Soạn đề KaTeX & SEB, khảo thí kho đề tập trung và tra cứu toàn bộ lịch sử làm bài.',
    href: '/new-sen-ground',
    tone: 'from-[#4F46E5] via-[#7C3AED] to-[#EC4899]',
    badge: 'Mới',
    icon: Rocket,
    category: 'study',
  },
  {
    key: 'sen-read',
    title: 'Phòng Đọc SenRead',
    description: 'Không gian đọc sách & bản thảo Canvas siêu nhẹ 60FPS, AI chia chương, dịch thuật song ngữ và giọng đọc Google.',
    href: '/read',
    tone: 'from-[#059669] via-[#10B981] to-[#34D399]',
    badge: 'Mới',
    icon: BookOpen,
    category: 'study',
  },
  {
    key: 'sen-chat',
    title: 'Sen Chat & SenAI',
    description: 'Nền tảng trò chuyện bảo mật E2EE, gửi tệp 1GB và tích hợp xưởng trợ lý SenAI Studio trực tiếp.',
    href: '/chat',
    tone: 'from-[#06B6D4] via-[#3B82F6] to-[#8B5CF6]',
    badge: 'Mới & E2EE',
    icon: MessageCircle,
    category: 'senai',
  },
  {
    key: 'senai',
    title: 'SenAI Studio',
    description: 'Xưởng AI cá nhân hoá để tạo đề, chấm bài và giải thích chi tiết.',
    href: '/new-senai-studio',
    tone: 'from-[#3DA9FC] via-[#00C2A8] to-[#5EEAD4]',
    badge: 'AI 2.0',
    icon: Sparkles,
    category: 'senai',
  },
  {
    key: 'sen-store',
    title: 'Cửa Hàng Sen',
    description: 'Trung tâm mua sắm 5-in-1: Nâng cấp Hội viên VIP, Gói SenAI & Quota, Ví SenCash, Ưu đãi độc quyền và Đổi Gift Code.',
    href: '/new-pay',
    tone: 'from-[#6366F1] via-[#8B5CF6] to-[#EC4899]',
    badge: 'Cửa hàng 5-in-1',
    icon: Crown,
    category: 'senai',
  },
  {
    key: 'seb-security',
    title: 'Sen Exam Canvas',
    description: 'Môi trường khảo thí trực tuyến bảo mật cao chống gian lận 100% qua Sen Exam Canvas.',
    href: 'https://seb.thicu.tailieufepn.senexam.me',
    tone: 'from-[#0EA5E9] via-[#0284C7] to-[#1D4ED8]',
    badge: 'Canvas',
    icon: ShieldCheck,
    category: 'math_exam',
  },
  {
    key: 'sengraph',
    title: 'SenGraph',
    description: 'Vẽ đồ thị hàm số 2D và mô hình không gian 3D tương tác cao cấp, tích hợp Sen AI Toán học.',
    href: 'https://sengraph.senexam.me',
    tone: 'from-[#06B6D4] via-[#0284C7] to-[#4F46E5]',
    badge: '2D & 3D',
    icon: Box,
    category: 'math_exam',
  },
  {
    key: 'senvideo',
    title: 'Sen Video',
    description: 'Video bài giảng ngắn gọn, sinh động giúp nắm bắt trọng tâm nhanh.',
    href: '/new-video',
    tone: 'from-[#F472B6] via-[#EC4899] to-[#DB2777]',
    badge: 'Mới',
    icon: Video,
    category: 'study',
  },
  {
    key: 'media',
    title: 'Sen Media 2.0',
    description: 'Cộng đồng sĩ tử, diễn đàn hỏi đáp bài tập và phòng chat thảo luận toàn quốc.',
    href: '/new-media',
    tone: 'from-[#818CF8] via-[#6366F1] to-[#38BDF8]',
    badge: 'Media',
    icon: MessageSquare,
    category: 'community',
  },
  {
    key: 'schedule',
    title: 'Lịch Học & Lịch Thi',
    description: 'Quản lý thời khóa biểu, lịch thi thử, cài đặt nhắc nhở và lặp lại thông minh.',
    href: '/new-schedule',
    tone: 'from-[#06B6D4] via-[#0EA5E9] to-[#3B82F6]',
    badge: 'Mới',
    icon: Calendar,
    category: 'community',
  },
  {
    key: 'focus',
    title: 'Chế độ Focus',
    description: 'Không gian học tập yên tĩnh, đếm giờ Pomodoro tăng hiệu suất tối đa.',
    href: '/new-focus',
    tone: 'from-[#F9C74F] via-[#F9844A] to-[#F3722C]',
    icon: Gauge,
    category: 'study',
  },
  {
    key: 'beta',
    title: 'Kênh Thử Nghiệm Beta',
    description: 'Trải nghiệm sớm các tính năng tương lai 2027, xem roadmap cập nhật và quản lý tham gia.',
    href: '/new-beta',
    tone: 'from-[#EC4899] via-[#8B5CF6] to-[#6366F1]',
    badge: 'Beta',
    icon: Sparkles,
    category: 'community',
  },
  {
    key: 'tinhdiem',
    title: 'Tính điểm thi',
    description: 'Công cụ tính điểm tốt nghiệp THPT, TSA và HSA chính xác nhất.',
    href: '/new-mark-calculate',
    tone: 'from-[#34D399] via-[#10B981] to-[#059669]',
    icon: TrendingUp,
    category: 'math_exam',
  },
  {
    key: 'student',
    title: 'Lớp Học Của Tôi',
    description: 'Tham gia lớp học bằng mã mời, xem các kỳ thi được giao và bảng điểm lớp.',
    href: '/new-student',
    tone: 'from-[#06B6D4] via-[#0EA5E9] to-[#3B82F6]',
    badge: 'Lớp học',
    icon: GraduationCap,
    category: 'study',
  },
  {
    key: 'phongthinghiem',
    title: 'Phòng thí nghiệm ảo',
    description: 'Trực quan hoá các định luật Lý - Hoá - Sinh qua mô phỏng tương tác.',
    href: '/new-labs',
    tone: 'from-[#A78BFA] via-[#8B5CF6] to-[#7C3AED]',
    icon: FlaskConical,
    category: 'math_exam',
  },
  {
    key: 'teacher',
    title: 'Cổng Giảng Viên',
    description: 'Soạn đề thi, quản lý lớp học, cấp mã mời và giám sát vi phạm thi cử.',
    href: '/new-teacher',
    tone: 'from-[#06B6D4] via-[#0EA5E9] to-[#0284C7]',
    badge: 'Teacher',
    icon: School,
    category: 'community',
  },
  {
    key: 'admin',
    title: 'Quản Trị Tối Cao',
    description: 'Giám sát hệ thống thời gian thực, giveaway SenCash và quản lý đề toàn trường.',
    href: '/new-admin-dashboard',
    tone: 'from-[#EF4444] via-[#DC2626] to-[#991B1B]',
    badge: 'Admin',
    icon: ShieldCheck,
    category: 'community',
  },
  {
    key: 'legacy-dashboard',
    title: 'Giao Diện Cũ (Legacy Dashboard)',
    description: 'Quay lại giao diện cũ để quản lý một số tính năng legacy (Chỉ Quản trị viên nhìn thấy).',
    href: '/legacy-dashboard',
    tone: 'from-[#64748B] via-[#475569] to-[#334155]',
    badge: 'Admin Legacy',
    icon: Settings,
    category: 'community',
  },
]

const clampPercent = (value: number) => Math.max(0, Math.min(100, value))

async function fetchSenaiQuota(accessToken?: string): Promise<{ used?: number; limit?: number } | null> {
  try {
    let token = accessToken
    if (!token) {
      const { data } = await supabase.auth.getSession()
      token = data?.session?.access_token
    }
    if (!token) return null
    const res = await fetch('/api/senai/quota', {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

function useIsDesktop() {
  return useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === 'undefined') return () => {}
      const mql = window.matchMedia('(min-width: 768px)')
      mql.addEventListener('change', onStoreChange)
      return () => mql.removeEventListener('change', onStoreChange)
    },
    () => (typeof window !== 'undefined' ? window.matchMedia('(min-width: 768px)').matches : true),
    () => true,
  )
}

function DeferredSection({ children, minHeight = 160 }: { children: ReactNode; minHeight?: number }) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (visible) return
    const el = hostRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '200px 0px' },
    )
    observer.observe(el)
    const fallbackTimer = setTimeout(() => {
      setVisible(true)
      observer.disconnect()
    }, 1500)
    return () => {
      clearTimeout(fallbackTimer)
      observer.disconnect()
    }
  }, [visible])

  return (
    <div ref={hostRef} style={!visible ? { minHeight } : undefined}>
      {visible ? children : null}
    </div>
  )
}

function NewDashboardContent() {
  const router = useRouter()
  const isDesktop = useIsDesktop()
  const { isBetaTester: hookBeta } = useNewUiPrefs()

  const [loading, setLoading] = useState(true)
  const [isDark, setIsDark] = useState(false)
  const [isEcoMode, setIsEcoMode] = useState(false)
  const [isBetaTester, setIsBetaTester] = useState(false)
  const [query, setQuery] = useState('')
  const [streakDays, setStreakDays] = useState(0)
  const [submissionCount, setSubmissionCount] = useState(0)
  const [activeAnnouncements, setActiveAnnouncements] = useState(0)
  const [vipUntil, setVipUntil] = useState<string | null>(null)
  const [planTier, setPlanTier] = useState<string | null>(null)
  const [bootTs] = useState<number>(() => Date.now())
  const [showDailyStreakModal, setShowDailyStreakModal] = useState(false)
  const [autoRenewMessage, setAutoRenewMessage] = useState<string | null>(null)

  // User profile state
  const [fullName, setFullName] = useState('')
  const [school, setSchool] = useState('')
  const [province, setProvince] = useState('')
  const [targetExams, setTargetExams] = useState<string[]>([])
  const [senCash, setSenCash] = useState<number>(0)
  const [userRole, setUserRole] = useState<string>('student')
  const [userEmail, setUserEmail] = useState<string>('')
  const [userId, setUserId] = useState<string>('')

  // SenAI Tier & Quota state
  const [senaiTier, setSenaiTier] = useState<string>('free')
  const [senaiTierExpiresAt, setSenaiTierExpiresAt] = useState<string | null>(null)
  const [senaiTierPermanent, setSenaiTierPermanent] = useState<boolean>(false)
  const [senaiQuotaUsed, setSenaiQuotaUsed] = useState<number>(0)
  const [senaiQuotaLimit, setSenaiQuotaLimit] = useState<number>(10)
  const [dashboardStudioEnabled, setDashboardStudioEnabled] = useState<boolean>(true)
  const [vnuStats, setVnuStats] = useState<{ publishedCount: number; progressPercent: number | null } | null>(null)
  const [userEmailConfirmed, setUserEmailConfirmed] = useState<boolean>(false)
  const [portalStats, setPortalStats] = useState<{ courseCount: number; progressPercent: number | null } | null>(null)

  // Google link state
  const [linkedGoogle, setLinkedGoogle] = useState(false)
  const [googleLinkingLoading, setGoogleLinkingLoading] = useState(false)
  const [showGoogleGuide, setShowGoogleGuide] = useState(false)

  // Sen 2FA state
  const [hasMfaEnrolled, setHasMfaEnrolled] = useState(false)
  const [mfaFactorId, setMfaFactorId] = useState('')
  const [mfaLoading, setMfaLoading] = useState(false)
  const [showMfaGuide, setShowMfaGuide] = useState(false)
  const [showMfaEnrollModal, setShowMfaEnrollModal] = useState(false)
  const [mfaQrCode, setMfaQrCode] = useState('')
  const [mfaSecret, setMfaSecret] = useState('')
  const [mfaSetupCode, setMfaSetupCode] = useState('')
  const [copiedMfaSecret, setCopiedMfaSecret] = useState(false)

  // Hiển thị phiên bản Web (2.0 vs 2.0.2194023.4923.01)
  const [savingSettings, setSavingSettings] = useState(false)
  const [chatBubbleEnabled, setChatBubbleEnabled] = useState(true)
  const [needsProfileCompletion, setNeedsProfileCompletion] = useState(false)
  const [incompleteProfileData, setIncompleteProfileData] = useState<{
    full_name?: string | null
    class_name?: string | null
    school?: string | null
    province?: string | null
    phone_number?: string | null
    phone?: string | null
  } | null>(null)

  const deferredQuery = useDeferredValue(query)

  useEffect(() => {
    let disposed = false
    const dark = document.documentElement.classList.contains('dark') || localStorage.getItem('theme') === 'dark'
    if (dark) document.documentElement.classList.add('dark')
    setIsDark(dark)
    setIsEcoMode(isEcoModeActive())
    setChatBubbleEnabled(localStorage.getItem('sen_chat_bubble_disabled') !== '1')
    setDashboardStudioEnabled(localStorage.getItem('sen_dashboard_studio_disabled') !== '1')

    // Safety timeout: không bao giờ để loading bị đơ quá 1.2 giây
    const safetyTimeout = setTimeout(() => {
      if (!disposed) setLoading(false)
    }, 1200)

    const init = async () => {
      try {
        const { data: sessData } = await supabase.auth.getSession()
        let activeSession = sessData?.session || null
        let user = activeSession?.user || null
        if (!user) {
          try {
            const { data: authData } = await supabase.auth.getUser()
            user = authData?.user || null
          } catch {}
        }

        // Nếu chưa có session (có thể đang hydrate từ OAuth callback), kiểm tra lại sau 500ms
        if (!user) {
          await new Promise((resolve) => setTimeout(resolve, 500))
          if (disposed) return
          const { data: retrySess } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }))
          activeSession = retrySess?.session || null
          user = activeSession?.user || null
          if (!user) {
            const { data: retryAuth } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }))
            user = retryAuth?.user || null
          }
        }

        if (disposed) return

        if (!user) {
          router.replace('/new-idp')
          return
        }

        const accessToken = activeSession?.access_token
        const emailConfirmed = Boolean(user.email_confirmed_at || (user as any).confirmed_at)

        if (!disposed) {
          setUserEmail(user.email || '')
          setUserEmailConfirmed(emailConfirmed)
          setUserId(user.id)
          const isGoogle = user.app_metadata?.provider === 'google' || user.identities?.some((id) => id.provider === 'google')
          setLinkedGoogle(!!isGoogle)
        }

        const [profileSettled, submissionsSettled, announcementsSettled, quotaSettled, overviewSettled] =
          await Promise.allSettled([
            supabase
              .from('profiles')
              .select('is_beta_tester, full_name, class_name, phone_number, phone, theme_color, ui_mode, vip_expires_at, plan_tier, target_exams, school, province, sencash_balance, role, streak_days, last_checkin_date, chat_bubble_disabled, senai_tier, senai_tier_expires_at, senai_tier_permanent')
              .eq('id', user.id)
              .maybeSingle(),
            supabase
              .from('submissions')
              .select('id', { count: 'exact', head: true })
              .eq('user_id', user.id),
            supabase
              .from('announcements')
              .select('id')
              .order('created_at', { ascending: false }),
            fetchSenaiQuota(accessToken),
            fetch('/api/dhqghn/overview', {
              headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
              cache: 'no-store',
            }).then((r) => (r.ok ? r.json() : null)),
          ])

        const profile = profileSettled.status === 'fulfilled' ? (profileSettled.value?.data || null) : null
        const submissionsRes = submissionsSettled.status === 'fulfilled' ? submissionsSettled.value : null
        const announcementsRes = announcementsSettled.status === 'fulfilled' ? announcementsSettled.value : null
        const qData = quotaSettled.status === 'fulfilled' ? quotaSettled.value : null
        const vnuRes = overviewSettled.status === 'fulfilled' ? overviewSettled.value : null
        const beta = profile ? profile.is_beta_tester === true : (localStorage.getItem('senexam_beta_tester') === '1')

        if (!disposed) {
          setIsBetaTester(beta)
          if (typeof window !== 'undefined') {
            localStorage.setItem('senexam_beta_tester', beta ? '1' : '0')
          }
          setFullName(profile?.full_name?.trim() || user.user_metadata?.full_name || 'Bạn')
          setSchool(profile?.school || '')
          setProvince(profile?.province || '')
          setTargetExams(Array.isArray(profile?.target_exams) ? profile.target_exams : [])
          setSenCash(profile?.sencash_balance || 0)
          const role = profile?.role || 'student'
          setUserRole(role)
          setVipUntil(profile?.vip_expires_at || null)
          setPlanTier(profile?.plan_tier || null)
          setSubmissionCount(submissionsRes?.count || 0)

          // Cập nhật hạng SenAI & thời hạn
          setSenaiTier(profile?.senai_tier || 'free')
          setSenaiTierExpiresAt(profile?.senai_tier_expires_at || null)
          setSenaiTierPermanent(!!profile?.senai_tier_permanent)

          if (qData && typeof qData.used === 'number') {
            setSenaiQuotaUsed(qData.used)
            if (typeof qData.limit === 'number') setSenaiQuotaLimit(qData.limit)
          }

          if (vnuRes?.success && Array.isArray(vnuRes.subjects)) {
            const pubList = vnuRes.subjects.filter((s: any) => s.status === 'published')
            const avgProg =
              pubList.length > 0
                ? Math.round(pubList.reduce((acc: number, s: any) => acc + (Number(s.progressPercent) || 0), 0) / pubList.length)
                : null
            setVnuStats({ publishedCount: pubList.length, progressPercent: avgProg })
          }

          if (isVerifiedVnuUser(user, role)) {
            fetch('/api/portal/overview', {
              headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
              cache: 'no-store',
            })
              .then((r) => (r.ok ? r.json() : null))
              .then((pData) => {
                if (!disposed && pData?.stats) {
                  setPortalStats({
                    courseCount: Number(pData.stats.courseCount || 0),
                    progressPercent:
                      typeof pData.stats.overallProgress === 'number'
                        ? pData.stats.overallProgress
                        : null,
                  })
                }
              })
              .catch(() => {})
          }

          // Mở giao diện ngay lập tức khi đã có profile
          setLoading(false)

          if (profile && (!profile.school || !profile.class_name || (!profile.phone_number && !profile.phone))) {
            setIncompleteProfileData({
              full_name: profile.full_name || user.user_metadata?.full_name || '',
              class_name: profile.class_name || '',
              school: profile.school || '',
              province: profile.province || '',
              phone_number: profile.phone_number || '',
              phone: profile.phone || '',
            })
            setNeedsProfileCompletion(true)
          }

          // Đồng bộ cài đặt bong bóng chat từ Supabase Cloud
          if (typeof profile?.chat_bubble_disabled === 'boolean') {
            const isOff = profile.chat_bubble_disabled
            setChatBubbleEnabled(!isOff)
            if (typeof window !== 'undefined') {
              if (isOff) {
                localStorage.setItem('sen_chat_bubble_disabled', '1')
              } else {
                localStorage.removeItem('sen_chat_bubble_disabled')
              }
            }
          }

          // Tính thông báo chưa đọc an toàn
          let readIds: string[] = []
          try {
            readIds = JSON.parse(localStorage.getItem(`sen_read_announcements_${user.id}`) || '[]')
            if (!Array.isArray(readIds)) readIds = []
          } catch {
            readIds = []
          }
          const unreadCount = (Array.isArray(announcementsRes?.data) ? announcementsRes.data : []).filter((a: any) => a?.id && !readIds.includes(a.id)).length
          setActiveAnnouncements(unreadCount)

          setStreakDays(profile?.streak_days || 1)

          // Tác vụ nền không chặn render ban đầu
          if (!profile) {
            ensureStudentProfile(user.id).catch((e) => {
              console.warn('ensureStudentProfile delay in dashboard:', e)
            })
          }

          supabase.auth.mfa.listFactors()
            .then(({ data: factorsData }) => {
              const verifiedFactor = factorsData?.totp?.find((f: any) => f.status === 'verified')
              if (!disposed && verifiedFactor) {
                setHasMfaEnrolled(true)
                setMfaFactorId(verifiedFactor.id)
              }
            })
            .catch((mfaErr) => {
              console.warn('Lỗi kiểm tra Sen 2FA:', mfaErr)
            })

          // Tự động kiểm tra gia hạn VIP/Sen AI bằng SC (tự hủy nếu không đủ tiền)
          processAutoRenew(user.id)
            .then((autoRenewRes) => {
              if (autoRenewRes.messages.length > 0 && !disposed) {
                setAutoRenewMessage(autoRenewRes.messages.join(' • '))
                supabase
                  .from('profiles')
                  .select('sencash_balance, vip_expires_at')
                  .eq('id', user.id)
                  .maybeSingle()
                  .then(({ data: updatedP }) => {
                    if (updatedP && !disposed) {
                      setSenCash(updatedP.sencash_balance || 0)
                      setVipUntil(updatedP.vip_expires_at || null)
                    }
                  })
              }
            })
            .catch(() => {})
        }
      } catch (err: any) {
        if (err?.name === 'AbortError' || String(err).includes('aborted')) return
        console.error('Lỗi khởi tạo Dashboard:', err)
      } finally {
        if (!disposed) {
          setLoading(false)
        }
        clearTimeout(safetyTimeout)
      }
    }

    init()

    const onQuotaChanged = async () => {
      const qData = await fetchSenaiQuota()
      if (!disposed && qData && typeof qData.used === 'number') {
        setSenaiQuotaUsed(qData.used)
        if (typeof qData.limit === 'number') setSenaiQuotaLimit(qData.limit)
      }
    }
    window.addEventListener('senai-quota-updated', onQuotaChanged)

    return () => {
      disposed = true
      window.removeEventListener('senai-quota-updated', onQuotaChanged)
    }
  }, [router, hookBeta])

  const filteredActions = useMemo(() => {
    // Ẩn nút Admin & Teacher & Legacy Dashboard nếu user không có quyền
    const isAdmin =
      userRole === 'admin' ||
      userRole === 'super_admin' ||
      userRole === 'collab' ||
      userEmail === 'hoangbinhminh2508@gmail.com'
    const isVnuPortalEligible = isVerifiedVnuUser(
      { email: userEmail, email_confirmed_at: userEmailConfirmed ? 'verified' : null },
      isAdmin ? 'admin' : userRole
    )
    const isStudioSunset = Date.now() >= 1797267600000 // 2026-12-15T00:00:00+07:00
    const allowedActions = QUICK_ACTIONS.filter((item) => {
      if (item.key === 'vnu-portal' || item.key === 'dhqghn-dashboard') {
        return isVnuPortalEligible
      }
      // Sau ngày 15/12/2026, nút SenAI Studio tự động biến mất và chuyển hoàn toàn sang Sen Chat
      if (item.key === 'senai' && isStudioSunset) {
        return false
      }
      if (item.key === 'admin' || item.key === 'legacy-dashboard') {
        return isAdmin
      }
      if (item.key === 'teacher') {
        return userRole === 'teacher' || isAdmin
      }
      return true
    })

    const normalized = deferredQuery.trim().toLowerCase()
    if (!normalized) return allowedActions
    return allowedActions.filter((item) => {
      const hay = `${item.title} ${item.description}`.toLowerCase()
      return hay.includes(normalized)
    })
  }, [deferredQuery, userRole, userEmail, userEmailConfirmed])

  const displayActions = filteredActions

  const focusScore = useMemo(() => {
    const base = submissionCount * 12 + streakDays * 4
    return clampPercent(base)
  }, [submissionCount, streakDays])

  const vipLabel = useMemo(() => {
    if (!vipUntil) return 'Gói Miễn phí'
    const expires = new Date(vipUntil)
    if (Number.isNaN(expires.getTime()) || expires.getTime() < bootTs) return 'Gói Miễn phí'
    return `VIP đến ${expires.toLocaleDateString('vi-VN')}`
  }, [bootTs, vipUntil])

  const isVipUser = useMemo(() => {
    if (userRole === 'admin' || userRole === 'collab') return true
    if (!vipUntil) return false
    const expires = new Date(vipUntil)
    return !Number.isNaN(expires.getTime()) && expires.getTime() >= bootTs
  }, [userRole, vipUntil, bootTs])

  const vipPlanName = useMemo(() => {
    if (!isVipUser) return 'Gói Miễn phí'
    return getPlanTierName(planTier)
  }, [isVipUser, planTier])

  const effectiveSenaiTier = useMemo(() => {
    return getEffectiveSenaiTier({
      senai_tier: senaiTier,
      senai_tier_expires_at: senaiTierExpiresAt,
      senai_tier_permanent: senaiTierPermanent,
    })
  }, [senaiTier, senaiTierExpiresAt, senaiTierPermanent])

  const senaiTierLabel = useMemo(() => {
    return SENAI_TIER_LABEL[effectiveSenaiTier] || 'SenAI'
  }, [effectiveSenaiTier])

  const effectiveDailyLimit = useMemo(() => {
    const baseLimit = SENAI_TIER_DAILY_LIMIT[effectiveSenaiTier] || 10
    return getTotalSenaiDailyLimit(baseLimit, planTier as any)
  }, [effectiveSenaiTier, planTier])

  const remainingSenaiQuestions = useMemo(() => {
    return Math.max(0, effectiveDailyLimit - senaiQuotaUsed)
  }, [effectiveDailyLimit, senaiQuotaUsed])

  const canUseSenAiStudio = useMemo(() => {
    if (userRole === 'admin' || userRole === 'collab' || userEmail === 'hoangbinhminh2508@gmail.com') return true
    return effectiveSenaiTier === 'ultra' || effectiveSenaiTier === 'max'
  }, [userRole, userEmail, effectiveSenaiTier])

  const toggleDashboardStudio = () => {
    const nextVal = !dashboardStudioEnabled
    setDashboardStudioEnabled(nextVal)
    if (nextVal) {
      localStorage.removeItem('sen_dashboard_studio_disabled')
    } else {
      localStorage.setItem('sen_dashboard_studio_disabled', '1')
    }
  }

  const greeting = useMemo(() => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Chào buổi sáng'
    if (hour < 18) return 'Chào buổi chiều'
    return 'Chào buổi tối'
  }, [])

  const greetingSubtext = useMemo(() => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Khởi đầu ngày mới tràn đầy năng lượng ôn thi nhé!'
    if (hour < 18) return 'Duy trì phong độ học tập bứt phá buổi chiều nào!'
    return 'Ôn luyện lại kiến thức và hoàn thành mục tiêu hôm nay thôi!'
  }, [])

  // Chuyển đổi Dark Mode
  const toggleDarkMode = () => {
    const nextDark = !isDark
    setIsDark(nextDark)
    if (nextDark) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('theme', 'light')
    }
  }

  // Chuyển đổi Chế độ Siêu Mượt & Tiết Kiệm Pin (Eco Mode)
  const toggleEcoMode = () => {
    const next = !isEcoMode
    setIsEcoMode(next)
    setEcoModeActive(next)
  }

  // Tắt / Bật SenAI Bong bóng chat nổi
  const toggleChatBubble = () => {
    const nextVal = !chatBubbleEnabled
    setChatBubbleEnabled(nextVal)
    if (nextVal) {
      localStorage.removeItem('sen_chat_bubble_disabled')
    } else {
      localStorage.setItem('sen_chat_bubble_disabled', '1')
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('sen-chat-bubble-setting-changed', { detail: { enabled: nextVal } })
      )
    }
    // Đồng bộ lên Supabase Cloud cho tài khoản người dùng
    if (userId) {
      supabase
        .from('profiles')
        .update({ chat_bubble_disabled: !nextVal })
        .eq('id', userId)
        .then(() => {})
        .catch(() => {})
    }
  }

  // Liên kết tài khoản Google
  const handleLinkGoogle = async () => {
    setGoogleLinkingLoading(true)
    try {
      if (linkedGoogle) {
        alert('Tài khoản của bạn đã được liên kết với Google!')
        return
      }
      await linkWithGoogle('/new-dashboard')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Vui lòng cấu hình Google Provider trên Supabase.'
      alert(`Không thể liên kết Google: ${msg}`)
    } finally {
      setGoogleLinkingLoading(false)
    }
  }

  // Xử lý bật/tắt Sen 2FA (Authenticator)
  const handleToggleMfa = async () => {
    if (hasMfaEnrolled) {
      const conf = window.confirm('Bạn có chắc chắn muốn tắt xác thực Sen 2FA cho tài khoản này?')
      if (!conf) return
      setMfaLoading(true)
      try {
        if (mfaFactorId) {
          await supabase.auth.mfa.unenroll({ factorId: mfaFactorId })
        }
        setHasMfaEnrolled(false)
        setMfaFactorId('')
        alert('Đã tắt Sen 2FA thành công.')
      } catch (err: any) {
        alert(`Không thể tắt Sen 2FA: ${err.message || 'Lỗi không xác định'}`)
      } finally {
        setMfaLoading(false)
      }
    } else {
      await handleStartMfaEnrollment()
    }
  }

  // Khởi tạo cài đặt Sen 2FA trực tiếp trong Dashboard
  const handleStartMfaEnrollment = async () => {
    setMfaLoading(true)
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        issuer: 'SenExam',
      })
      if (error) throw error
      if (data) {
        setMfaFactorId(data.id)
        if (data.totp?.qr_code) setMfaQrCode(data.totp.qr_code)
        if (data.totp?.secret) setMfaSecret(data.totp.secret)
        setShowMfaEnrollModal(true)
      }
    } catch (err: any) {
      alert(`Không thể khởi tạo Sen 2FA: ${err.message || 'Vui lòng thử lại sau.'}`)
    } finally {
      setMfaLoading(false)
    }
  }

  // Xác nhận kích hoạt Sen 2FA với mã 6 số từ ứng dụng
  const handleConfirmMfaEnrollment = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanCode = mfaSetupCode.trim().replace(/[^0-9]/g, '')
    if (cleanCode.length !== 6) {
      alert('Vui lòng nhập đủ 6 chữ số từ ứng dụng Authenticator.')
      return
    }
    setMfaLoading(true)
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: mfaFactorId,
        code: cleanCode,
      })
      if (error) throw error
      setHasMfaEnrolled(true)
      setShowMfaEnrollModal(false)
      setMfaQrCode('')
      setMfaSecret('')
      setMfaSetupCode('')
      alert('🎉 Đã kích hoạt bảo vệ Sen 2FA thành công cho tài khoản của bạn!')
    } catch (err: any) {
      alert(`Mã xác thực không hợp lệ: ${err.message || 'Vui lòng kiểm tra lại mã trên ứng dụng.'}`)
    } finally {
      setMfaLoading(false)
    }
  }

  // Đăng xuất
  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/new-idp')
  }

  if (loading) {
    return (
      <ModernLoading
        isDark={isDark}
        themeColor="indigo"
        title="SenExam Dashboard 2.0"
        subtitle="Đang tải không gian học tập & tối ưu trải nghiệm..."
      />
    )
  }

  const themeVars = getModernThemeVars('sky', isDark)

  return (
    <main
      className={`${headingFont.variable} ${bodyFont.variable} min-h-screen text-[#1A1A1A] dark:text-slate-100 transition-colors duration-300`}
      style={{
        ...themeVars,
        background: isDark
          ? 'radial-gradient(circle at 12% 8%, rgba(56, 189, 248, 0.15), transparent 35%), radial-gradient(circle at 88% 12%, rgba(59, 130, 246, 0.12), transparent 28%), radial-gradient(circle at 80% 75%, rgba(14, 165, 233, 0.15), transparent 32%), var(--bg)'
          : 'radial-gradient(circle at 12% 8%, rgba(186, 230, 253, 0.45), transparent 35%), radial-gradient(circle at 88% 12%, rgba(191, 219, 254, 0.4), transparent 28%), radial-gradient(circle at 80% 75%, rgba(224, 242, 254, 0.45), transparent 32%), var(--bg)',
      }}
    >
      <section className="mx-auto w-full max-w-7xl px-4 pb-12 pt-4 sm:pt-6 sm:px-6 lg:px-8">
        
        {/* ========================================================================= */}
        {/* GIAO DIỆN MOBILE TỐI ƯU CHO ĐIỆN THOẠI (block md:hidden)                 */}
        {/* Chỉ hiển thị: Top-right VIP & SC, Ô chào buổi, Thanh tiến trình mobile,   */}
        {/* Nút liên kết Google & Cài đặt web. Tính năng xem qua Bottom Navbar.      */}
        {/* ========================================================================= */}
        {!isDesktop ? (
        <div className="space-y-4 pb-6">
          
          {/* 1. Header Mobile: Góc trên bên trái là Hồ sơ, GÓC TRÊN BÊN PHẢI HIỂN THỊ VIP GÌ VÀ SỐ SC */}
          <div className="flex items-center justify-between gap-2 pt-1 pb-1">
            <Link href="/new-profile" className="flex items-center gap-2.5 group min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 via-rose-500 to-indigo-600 text-white font-black text-sm shadow-md group-hover:scale-105 transition">
                <User className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <span className="text-sm font-black text-slate-900 dark:text-white block truncate max-w-[130px]" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                  {fullName}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold block truncate">
                  {userRole === 'admin' ? 'Quản trị viên' : userRole === 'teacher' ? 'Giáo viên' : 'Học sinh'}
                </span>
              </div>
            </Link>

            {/* GÓC TRÊN BÊN PHẢI: VIP GÌ VÀ SỐ SC */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* VIP Label Badge */}
              <Link
                href="/new-pay?tab=vip"
                className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-black text-amber-600 dark:text-amber-400 shadow-xs active:scale-95 transition"
                title={`${vipPlanName} • ${vipLabel}`}
              >
                <Crown className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <span className="max-w-[95px] truncate font-sans">{vipPlanName}</span>
              </Link>

              {/* SenCash Balance */}
              <Link
                href="/new-pay?tab=wallet"
                className="inline-flex items-center gap-1 rounded-full border border-pink-500/30 bg-pink-500/10 px-2.5 py-1 text-[11px] font-black text-pink-600 dark:text-pink-400 shadow-xs active:scale-95 transition"
                title={`${senCash.toLocaleString('vi-VN')} SenCash`}
              >
                <CreditCard className="h-3.5 w-3.5 text-pink-500 shrink-0" />
                <span className="font-sans">{senCash.toLocaleString('vi-VN')} SC</span>
              </Link>
            </div>
          </div>

          {/* 2. Ô Chào Các Buổi */}
          <div className="relative overflow-hidden rounded-[26px] border border-black/10 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 p-4.5 shadow-sm">
            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full pointer-events-none opacity-30 bg-[radial-gradient(circle,rgba(244,63,94,0.3)_0%,transparent_70%)]" />
            <div className="absolute -left-8 bottom-0 h-28 w-28 rounded-full pointer-events-none opacity-30 bg-[radial-gradient(circle,rgba(20,184,166,0.25)_0%,transparent_70%)]" />

            <div className="relative">
              <div className="flex items-center gap-1.5">
                {isVipUser ? (
                  planTier === 'sen_one' ? (
                    <span className="inline-flex items-center px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-400/25 via-pink-400/25 to-indigo-500/25 dark:from-amber-500/20 dark:via-pink-500/20 dark:to-indigo-500/20 text-amber-950 dark:text-amber-200 border border-amber-500/40 shadow-[0_2px_12px_rgba(245,158,11,0.25)]">
                      <span className="bg-gradient-to-r from-amber-700 via-rose-600 to-indigo-600 dark:from-amber-300 dark:via-rose-300 dark:to-indigo-300 bg-clip-text text-transparent font-black">
                        SEN ONE
                      </span>
                    </span>
                  ) : planTier === 'premium_plus' ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-500/25 via-yellow-400/35 to-amber-500/25 dark:from-amber-500/25 dark:via-yellow-400/25 dark:to-amber-500/25 text-amber-950 dark:text-amber-200 border border-amber-500/50 shadow-[0_2px_10px_rgba(217,119,6,0.22)]">
                      <Crown className="h-3 w-3 text-amber-700 dark:text-amber-400 fill-amber-500/30" />
                      <span className="bg-gradient-to-r from-amber-950 via-amber-800 to-yellow-900 dark:from-amber-200 dark:via-yellow-100 dark:to-amber-300 bg-clip-text text-transparent font-black flex items-center">
                        PREMIUM<span className="text-amber-600 dark:text-yellow-300 font-black ml-0.5 text-xs drop-shadow-[0_0_8px_rgba(245,158,11,0.9)]">+</span>
                      </span>
                    </span>
                  ) : planTier === 'premium' ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-400/25 via-amber-300/35 to-yellow-400/25 dark:from-amber-500/20 dark:via-yellow-400/20 dark:to-amber-500/20 text-amber-950 dark:text-amber-300 border border-amber-600/40 dark:border-amber-400/50 shadow-[0_2px_8px_rgba(217,119,6,0.18)] dark:shadow-[0_0_12px_rgba(245,158,11,0.25)]">
                      <Crown className="h-3 w-3 text-amber-800 dark:text-amber-400 fill-amber-500/30" />
                      <span className="bg-gradient-to-r from-amber-950 via-amber-800 to-yellow-900 dark:from-amber-300 dark:via-yellow-200 dark:to-amber-400 bg-clip-text text-transparent font-black">
                        PREMIUM
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-900 dark:text-amber-300 border border-amber-500/30">
                      <Crown className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                      <span className="font-black">SEN VIP</span>
                    </span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                    <Zap className="h-3 w-3" /> SenExam
                  </span>
                )}
                {isBetaTester && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                    <Sparkles className="h-2.5 w-2.5" /> Beta Member
                  </span>
                )}
              </div>

              <h2 className="mt-2 text-2xl font-black text-slate-900 dark:text-white leading-tight" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                {greeting}, {fullName}! 👋
              </h2>
              <p className="mt-1 text-xs text-[#4B5563] dark:text-slate-300 font-medium leading-relaxed" style={{ fontFamily: 'var(--font-newdash-body)' }}>
                {greetingSubtext}
              </p>

              {(school || province) && (
                <div className="mt-2.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-semibold truncate pt-1 border-t border-black/5 dark:border-white/5">
                  {school && <span className="truncate">🏫 {school}</span>}
                  {school && province && <span>•</span>}
                  {province && <span>📍 {province}</span>}
                </div>
              )}
            </div>
          </div>

          {/* 3 Quick Cards: Ví Sen, Sen VIP, SenAI Quota */}
          <div className="grid grid-cols-3 gap-2">
            <Link
              href="/new-pay?tab=wallet"
              className="rounded-2xl border border-amber-500/25 bg-amber-500/10 dark:bg-amber-500/15 p-2.5 text-center active:scale-95 transition"
            >
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                <CreditCard className="h-3 w-3 text-amber-500" /> Ví Sen
              </div>
              <p className="mt-1 text-xs font-black text-amber-900 dark:text-amber-200 truncate" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                {senCash.toLocaleString('vi-VN')} SC
              </p>
            </Link>

            <Link
              href="/new-pay?tab=vip"
              className="rounded-2xl border border-rose-500/25 bg-rose-500/10 dark:bg-rose-500/15 p-2.5 text-center active:scale-95 transition"
            >
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                <Crown className="h-3 w-3 text-rose-500" /> Sen VIP
              </div>
              <p className="mt-1 text-xs font-black text-rose-900 dark:text-rose-200 truncate" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                {isVipUser ? vipPlanName : 'Miễn phí'}
              </p>
            </Link>

            <Link
              href="/new-pay?tab=quota"
              className="rounded-2xl border border-purple-500/25 bg-purple-500/10 dark:bg-purple-500/15 p-2.5 text-center active:scale-95 transition"
            >
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-purple-700 dark:text-purple-300">
                <Brain className="h-3 w-3 text-purple-500" /> SenAI
              </div>
              <p className="mt-1 text-xs font-black text-purple-900 dark:text-purple-200 truncate" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                {remainingSenaiQuestions}/{effectiveDailyLimit}
              </p>
            </Link>
          </div>

          {/* SenAI Studio Quick Workspace trên Mobile (Thành viên SenAI Ultra / Max) */}
          {canUseSenAiStudio && dashboardStudioEnabled && (
            <div className="pt-1">
              <DeferredSection minHeight={220}>
                <DashboardSenAiStudio
                  userId={userId}
                  tierLabel={senaiTierLabel}
                  effectiveTier={effectiveSenaiTier}
                  remainingQuestions={remainingSenaiQuestions}
                  dailyLimit={effectiveDailyLimit}
                  onQuotaUpdated={() => {
                    fetchSenaiQuota().then((q) => {
                      if (q && typeof q.used === 'number') setSenaiQuotaUsed(q.used)
                      if (q && typeof q.limit === 'number') setSenaiQuotaLimit(q.limit)
                    })
                  }}
                />
              </DeferredSection>
            </div>
          )}

          {/* 3. Thanh Tiến Trình Được Thiết Kế Lại Cho Mobile */}
          <div className="relative overflow-hidden rounded-[26px] border border-black/10 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 p-4.5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-rose-500 text-white shadow-xs">
                  <TrendingUp className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                    Tiến Độ & Năng Lượng Học Tập
                  </h3>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">
                    Đồng bộ thời gian thực
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-black text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
                {focusScore}% Focus
              </span>
            </div>

            {/* 3 Chỉ Số Nhỏ Gọn */}
            <div className="mt-3.5 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setShowDailyStreakModal(true)}
                className="rounded-2xl border border-amber-500/25 bg-amber-500/10 dark:bg-amber-500/15 p-2.5 text-center active:scale-95 transition cursor-pointer group"
                title="Bấm để nhận quà điểm danh hàng ngày"
              >
                <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                  <Flame className="h-3 w-3 text-amber-500" /> Chuỗi
                </div>
                <p className="mt-1 text-base font-black text-amber-900 dark:text-amber-200" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                  {streakDays} ngày
                </p>
              </button>

              <Link
                href="/new-sen-ground?tab=history"
                className="rounded-2xl border border-black/5 dark:border-white/5 bg-teal-500/10 dark:bg-teal-500/15 p-2.5 text-center active:scale-95 transition"
              >
                <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-teal-700 dark:text-teal-300">
                  <BadgeCheck className="h-3 w-3 text-teal-500" /> Đã thi
                </div>
                <p className="mt-1 text-base font-black text-teal-900 dark:text-teal-200" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                  {submissionCount} đề
                </p>
              </Link>

              <div className="rounded-2xl border border-black/5 dark:border-white/5 bg-indigo-500/10 dark:bg-indigo-500/15 p-2.5 text-center">
                <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                  <Zap className="h-3 w-3 text-indigo-500" /> Điểm Focus
                </div>
                <p className="mt-1 text-base font-black text-indigo-900 dark:text-indigo-200" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                  {focusScore} pts
                </p>
              </div>
            </div>

            {/* Thanh Progress Bar Phát Sáng */}
            <div className="mt-3.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-slate-600 dark:text-slate-400">Chỉ số hoàn thành mục tiêu</span>
                <span className="text-pink-600 dark:text-pink-400 font-black">{focusScore}%</span>
              </div>
              <div className="relative h-3 w-full overflow-hidden rounded-full bg-black/5 dark:bg-white/10 p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 via-pink-500 to-indigo-600 shadow-[0_0_12px_rgba(236,72,153,0.5)] transition-all duration-700 ease-out"
                  style={{ width: `${Math.max(8, focusScore)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-0.5">
                <Link href="/new-sen-ground?tab=history" className="text-teal-600 dark:text-teal-400 font-bold hover:underline">
                  Xem chi tiết lịch sử bài làm →
                </Link>
                <span className="font-semibold">
                  {focusScore >= 80 ? '⚡ Phong độ đỉnh cao!' : focusScore >= 50 ? '🚀 Tiến độ rất tốt!' : '🌱 Hãy làm thêm đề!'}
                </span>
              </div>
            </div>
          </div>

          {/* 4. Banner Tiện Lợi: Mở Drawer Khám Phá Tất Cả Tính Năng Web */}
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('open-all-features'))
              }
            }}
            className="w-full flex items-center justify-between p-3.5 rounded-[22px] bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-amber-500/15 border border-pink-500/20 text-slate-900 dark:text-white shadow-xs active:scale-[0.99] transition text-left"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-pink-500 to-purple-600 text-white shadow-sm shrink-0">
                <Compass className="h-5 w-5 animate-spin-slow" />
              </div>
              <div>
                <h4 className="text-xs font-black" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                  Xem Tất Cả 22 Tính Năng Web
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                  Đề thi, phòng lab, SenGraph 3D, SenAI... Nhấn để mở Drawer
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-pink-500 shrink-0" />
          </button>

          {/* Card Chuỗi Học Tập Trên Mobile: Đặt giữa Khám phá tính năng và Liên kết Google */}
          <div className="rounded-[26px] border border-amber-500/25 bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-pink-500/10 dark:from-amber-500/15 dark:via-orange-500/10 dark:to-pink-500/15 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-rose-500 text-white shadow-xs">
                  <Flame className="h-4 w-4 fill-white" />
                </div>
                <div>
                  <h3 className="text-xs font-black text-slate-900 dark:text-white" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                    Chuỗi Học Tập Bền Bỉ
                  </h3>
                  <p className="text-[10px] text-amber-700 dark:text-amber-300 font-semibold">
                    Duy trì phong độ mỗi ngày
                  </p>
                </div>
              </div>
              <span className="text-base font-black text-amber-900 dark:text-amber-200" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                {streakDays} ngày 🔥
              </span>
            </div>

            <p className="mt-2 text-[11px] text-[#4B5563] dark:text-slate-300 font-medium leading-relaxed">
              {streakDays >= 7
                ? 'Tuyệt vời! Bạn đang duy trì chuỗi học tập rất đều đặn. Nhấn nhận quà để tích lũy SenCash!'
                : 'Điểm danh và làm bài mỗi ngày để tích lũy chuỗi học tập và nhận thưởng SenCash miễn phí.'}
            </p>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowDailyStreakModal(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 via-rose-500 to-indigo-600 text-white px-3 py-2 text-xs font-black shadow-xs active:scale-95 transition cursor-pointer"
              >
                <Gift className="h-3.5 w-3.5" /> Điểm Danh Nhận Quà SC
              </button>
            </div>
          </div>

          {/* 5. Nút / Thẻ Liên Kết Google Trên Mobile */}
          <div className="rounded-[26px] border border-black/10 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 p-4.5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <h3 className="font-black text-xs text-slate-900 dark:text-white">Tài khoản Google</h3>
              </div>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black ${linkedGoogle ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' : 'bg-slate-500/10 text-slate-600 dark:text-slate-400'}`}>
                {linkedGoogle ? '✓ Đã liên kết' : 'Chưa liên kết'}
              </span>
            </div>

            <p className="mt-2 text-[11px] text-[#4B5563] dark:text-slate-300 leading-relaxed font-medium">
              {linkedGoogle
                ? 'Đã kết nối tài khoản Google. Bạn có thể đăng nhập 1-chạm an toàn mọi lúc mọi nơi.'
                : 'Liên kết Google để đăng nhập tức thì chỉ 1 click, không lo quên mật khẩu.'}
            </p>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={handleLinkGoogle}
                disabled={googleLinkingLoading || linkedGoogle}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-3 py-2 text-xs font-black shadow-xs transition hover:opacity-90 active:scale-95 disabled:opacity-50"
              >
                {googleLinkingLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : linkedGoogle ? 'Đã liên kết Google' : 'Liên kết tài khoản Google'}
              </button>
              <button
                type="button"
                onClick={() => setShowGoogleGuide(!showGoogleGuide)}
                aria-label="Xem lợi ích bảo mật khi liên kết tài khoản Google"
                title="Lợi ích bảo mật"
                className="rounded-xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 p-2 text-xs font-bold transition hover:bg-black/10 min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
            </div>

            {showGoogleGuide && (
              <div className="mt-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-[11px] text-[#4B5563] dark:text-slate-300 space-y-1 animate-in fade-in">
                <p className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Lợi ích liên kết Google:
                </p>
                <ul className="list-disc pl-3.5 space-y-0.5 text-[10px]">
                  <li>Đăng nhập nhanh 1-chạm không cần nhớ mật khẩu.</li>
                  <li>Bảo mật tài khoản chuẩn xác thực Google Security.</li>
                </ul>
              </div>
            )}
          </div>

          {/* Thẻ Cài Đặt Sen 2FA Trên Mobile Nằm Dưới Liên Kết Google */}
          <div className="rounded-[26px] border border-black/10 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 p-4.5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                <h3 className="font-black text-xs text-slate-900 dark:text-white">Bảo mật Sen 2FA</h3>
              </div>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black ${hasMfaEnrolled ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' : 'bg-slate-500/10 text-slate-600 dark:text-slate-400'}`}>
                {hasMfaEnrolled ? '✓ Đã kích hoạt' : 'Chưa kích hoạt'}
              </span>
            </div>

            <p className="mt-2 text-[11px] text-[#4B5563] dark:text-slate-300 leading-relaxed font-medium">
              {hasMfaEnrolled
                ? 'Tài khoản được bảo vệ vững chắc bởi mã 6 số TOTP qua Google Authenticator hoặc Apple Passwords.'
                : 'Bảo vệ tài khoản và bài thi chống xâm nhập trái phép bằng mã xác thực 2 bước Sen 2FA.'}
            </p>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleMfa}
                disabled={mfaLoading}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-3 py-2 text-xs font-black shadow-xs transition hover:opacity-90 active:scale-95 disabled:opacity-50"
              >
                {mfaLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : hasMfaEnrolled ? 'Quản lý / Tắt Sen 2FA' : 'Kích hoạt Sen 2FA ngay'}
              </button>
              <button
                type="button"
                onClick={() => setShowMfaGuide(!showMfaGuide)}
                aria-label="Xem lợi ích bảo mật Sen 2FA"
                title="Lợi ích bảo mật"
                className="rounded-xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 p-2 text-xs font-bold transition hover:bg-black/10 min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
            </div>

            {showMfaGuide && (
              <div className="mt-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-[11px] text-[#4B5563] dark:text-slate-300 space-y-1 animate-in fade-in">
                <p className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Tiêu chuẩn bảo mật Sen 2FA:
                </p>
                <ul className="list-disc pl-3.5 space-y-0.5 text-[10px]">
                  <li>Mã 6 số TOTP đổi liên tục mỗi 30 giây bảo vệ cấp ngân hàng.</li>
                  <li>Tương thích Google Authenticator, Microsoft Authenticator, Apple Passwords.</li>
                </ul>
              </div>
            )}
          </div>

          {/* Thẻ Đổi Mật Khẩu Riêng Biệt Trên Mobile NẰM DƯỚI SEN 2FA */}
          <DeferredSection minHeight={76}>
            <SecurePasswordChangeCard userEmail={userEmail} isDark={isDark} defaultCollapsed={true} />
          </DeferredSection>

          {/* 6. Thẻ Cài Đặt Web Trên Mobile */}
          <div className="rounded-[26px] border border-black/10 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 p-4.5 shadow-sm space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                <Settings className="h-3.5 w-3.5 text-amber-500" /> Cài đặt & Tiện ích Web
              </h3>
              {savingSettings && <Loader2 className="h-3 w-3 animate-spin text-amber-500" />}
            </div>

            {/* Chế độ Sáng / Tối */}
            <div className="flex items-center justify-between pt-1">
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">Giao diện:</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">Chế độ sáng hoặc tối</p>
              </div>
              <button
                type="button"
                onClick={toggleDarkMode}
                aria-label={isDark ? 'Bật giao diện sáng' : 'Bật giao diện tối'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/15 bg-black/5 dark:bg-white/5 px-3 py-1.5 text-xs font-bold transition hover:bg-black/10"
              >
                {isDark ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-indigo-500" />}
                <span>{isDark ? 'Giao diện Tối' : 'Giao diện Sáng'}</span>
              </button>
            </div>

            {/* Chế độ Độc Quyền Mobile: Siêu Mượt, Ít Trong Suốt & Tiết Kiệm Pin */}
            <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10">
              <div className="pr-2">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">Siêu Mượt & Tiết Kiệm Pin:</p>
                  <span className="rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.2 text-[9px] font-black uppercase">
                    Mobile
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Ít trong suốt & tối giản hơn để giảm lag GPU, tránh nóng máy & tiết kiệm pin dưới nền
                </p>
              </div>
              <button
                type="button"
                onClick={toggleEcoMode}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition shrink-0 ${
                  isEcoMode
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shadow-xs'
                    : 'border-black/10 dark:border-white/15 bg-black/5 dark:bg-white/5 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Zap className={`h-3.5 w-3.5 ${isEcoMode ? 'text-emerald-500 fill-emerald-500' : 'text-slate-400'}`} />
                <span>{isEcoMode ? 'Bật' : 'Tắt'}</span>
              </button>
            </div>

            {/* Tắt / Bật SenAI Bong bóng chat */}
            <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10">
              <div className="pr-2">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">SenAI Bong bóng chat:</p>
                  <span className={`rounded-full px-1.5 py-0.2 text-[9px] font-black uppercase ${
                    chatBubbleEnabled 
                      ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400' 
                      : 'bg-slate-500/15 text-slate-500 dark:text-slate-400'
                  }`}>
                    {chatBubbleEnabled ? 'Đang hiện' : 'Đã ẩn'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Ẩn hoặc hiện bong bóng trợ lý SenAI nổi ở góc dưới màn hình
                </p>
              </div>
              <button
                type="button"
                onClick={toggleChatBubble}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition shrink-0 ${
                  chatBubbleEnabled
                    ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'border-black/10 dark:border-white/15 bg-black/5 dark:bg-white/5 text-slate-500 dark:text-slate-400'
                }`}
              >
                <MessageCircle className={`h-3.5 w-3.5 ${chatBubbleEnabled ? 'text-indigo-500' : 'text-slate-400'}`} />
                <span>{chatBubbleEnabled ? 'Bật' : 'Tắt'}</span>
              </button>
            </div>

            {/* Bật / Tắt SenAI Studio Ngoài Dashboard Trên Mobile */}
            {canUseSenAiStudio && (
              <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10">
                <div className="pr-2">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">SenAI Studio Dashboard:</p>
                    <span className={`rounded-full px-1.5 py-0.2 text-[9px] font-black uppercase ${
                      dashboardStudioEnabled 
                        ? 'bg-purple-500/15 text-purple-600 dark:text-purple-400' 
                        : 'bg-slate-500/15 text-slate-500 dark:text-slate-400'
                    }`}>
                      {dashboardStudioEnabled ? 'Đang mở' : 'Đã ẩn'}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Hiển thị xưởng hỏi bài SenAI Studio nhanh ngay tại Dashboard
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleDashboardStudio}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition shrink-0 ${
                    dashboardStudioEnabled
                      ? 'border-purple-500/40 bg-purple-500/15 text-purple-600 dark:text-purple-400 shadow-xs'
                      : 'border-black/10 dark:border-white/15 bg-black/5 dark:bg-white/5 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Sparkles className={`h-3.5 w-3.5 ${dashboardStudioEnabled ? 'text-purple-500' : 'text-slate-400'}`} />
                  <span>{dashboardStudioEnabled ? 'Bật' : 'Tắt'}</span>
                </button>
              </div>
            )}

            {/* Phiên bản hệ thống web (thế chỗ cho đổi mật khẩu cũ) */}
            <div className="pt-2 border-t border-black/10 dark:border-white/10 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">Phiên bản Web:</p>
                  <span className="rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.2 text-[9px] font-black uppercase">
                    Build
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Nhấn vào số phiên bản để xem nhật ký cập nhật
                </p>
              </div>
              <ExamVersionButton version={APP_VERSION} className="font-mono text-xs font-black px-2.5 py-1.5 rounded-xl border border-black/10 dark:border-white/15 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-slate-800 dark:text-slate-200 transition-all cursor-pointer shadow-xs active:scale-95 select-all" />
            </div>

            {/* Nút truy cập FEPN & SEB trên phiên bản web */}
            <div className="pt-2 border-t border-black/10 dark:border-white/10 space-y-1.5">
              <p className="text-xs font-bold text-slate-900 dark:text-white">Truy cập hệ thống mở rộng:</p>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/fepn-dashboard"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-sky-500/25 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 py-2 text-xs font-bold transition shadow-xs text-center"
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0" /> FEPN
                </Link>
                <Link
                  href="/seb-dashboard"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-indigo-500/25 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 py-2 text-xs font-bold transition shadow-xs text-center"
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" /> SEB
                </Link>
              </div>
            </div>

            {/* Nút Đăng xuất */}
            <div className="pt-2 border-t border-black/10 dark:border-white/10">
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Đăng xuất khỏi tài khoản"
                className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 py-2 text-xs font-bold transition border border-rose-500/20"
              >
                <LogOut className="h-3.5 w-3.5" /> Đăng xuất khỏi tài khoản
              </button>
            </div>
          </div>
        </div>
        ) : (
        <div>
        
        {/* BRANDING NHẬN DIỆN THƯƠNG HIỆU & HẠNG THÀNH VIÊN ĐẶT NGOÀI KHUNG THẺ */}
        <div className="mb-3.5 flex items-center justify-between px-2">
          <div className="flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt="SenExam Logo"
              width={32}
              height={32}
              sizes="32px"
              className="h-8 w-8 object-contain drop-shadow-md shrink-0 select-none"
            />
            {isVipUser ? (
              planTier === 'sen_one' ? (
                <span className="inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-gradient-to-r from-amber-400/25 via-pink-400/25 to-indigo-500/25 dark:from-amber-500/20 dark:via-pink-500/20 dark:to-indigo-500/20 border border-amber-500/40 shadow-[0_2px_14px_rgba(245,158,11,0.25)] text-amber-950 dark:text-amber-200">
                  <span className="bg-gradient-to-r from-amber-700 via-rose-600 to-indigo-600 dark:from-amber-300 dark:via-rose-300 dark:to-indigo-300 bg-clip-text text-transparent font-black tracking-widest">
                    SEN ONE
                  </span>
                </span>
              ) : planTier === 'premium_plus' ? (
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-gradient-to-r from-amber-400/30 via-yellow-300/40 to-amber-500/30 dark:from-amber-500/25 dark:via-yellow-400/25 dark:to-amber-500/25 border border-amber-500/50 shadow-[0_2px_14px_rgba(217,119,6,0.3)] text-amber-950 dark:text-amber-300">
                  <Crown className="h-4 w-4 text-amber-800 dark:text-amber-300 fill-amber-500/40" />
                  <span className="bg-gradient-to-r from-amber-950 via-amber-800 to-yellow-900 dark:from-amber-200 dark:via-yellow-100 dark:to-amber-300 bg-clip-text text-transparent font-black tracking-widest flex items-center">
                    PREMIUM<span className="text-amber-600 dark:text-yellow-300 font-black ml-0.5 text-sm drop-shadow-[0_0_8px_rgba(245,158,11,0.9)]">+</span>
                  </span>
                </span>
              ) : planTier === 'premium' ? (
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-gradient-to-r from-amber-400/25 via-amber-300/35 to-yellow-400/25 dark:from-amber-500/20 dark:via-yellow-400/20 dark:to-amber-500/20 border border-amber-600/40 dark:border-amber-400/50 shadow-[0_2px_12px_rgba(217,119,6,0.2)] dark:shadow-[0_0_20px_rgba(245,158,11,0.25)] text-amber-950 dark:text-amber-400">
                  <Crown className="h-4 w-4 text-amber-800 dark:text-amber-400 fill-amber-500/30" />
                  <span className="bg-gradient-to-r from-amber-950 via-amber-800 to-yellow-900 dark:from-amber-300 dark:via-yellow-200 dark:to-amber-400 bg-clip-text text-transparent font-black tracking-widest">
                    PREMIUM
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-amber-500/15 dark:bg-amber-500/20 border border-amber-500/30 text-amber-900 dark:text-amber-300">
                  <Crown className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <span className="font-black tracking-widest">
                    SEN VIP
                  </span>
                </span>
              )
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 shadow-xs">
                <Zap className="h-3.5 w-3.5" /> SenExam
              </span>
            )}

            {isBetaTester && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                <Sparkles className="h-3 w-3" /> Beta Member
              </span>
            )}
          </div>
        </div>

        {/* Thông Báo Tự Động Gia Hạn SC */}
        {autoRenewMessage && (
          <div className="mb-4 flex items-center justify-between rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-bold text-amber-700 dark:text-amber-300 animate-in fade-in slide-in-from-top-2">
            <span className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500 shrink-0" />
              {autoRenewMessage}
            </span>
            <button
              type="button"
              onClick={() => setAutoRenewMessage(null)}
              aria-label="Đóng thông báo tự động gia hạn"
              className="ml-3 rounded-lg p-2 text-amber-600 hover:bg-amber-500/20 transition cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
            >
              ✕
            </button>
          </div>
        )}

        {/* Banner Chào Mừng & Thống Kê Tổng Quan */}
        <div className="relative overflow-hidden rounded-[30px] border border-black/10 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 p-6 shadow-sm sm:p-8">
          <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full pointer-events-none opacity-30 bg-[radial-gradient(circle,rgba(244,63,94,0.3)_0%,transparent_70%)]" />
          <div className="absolute -left-12 bottom-0 h-40 w-40 rounded-full pointer-events-none opacity-30 bg-[radial-gradient(circle,rgba(20,184,166,0.25)_0%,transparent_70%)]" />

          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-balance text-3xl font-black leading-tight sm:text-4xl lg:text-5xl" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                {greeting}, {fullName}! 👋
              </h1>
              <p className="mt-2 text-sm text-[#4B5563] dark:text-slate-300 sm:text-base" style={{ fontFamily: 'var(--font-newdash-body)' }}>
                Sẵn sàng cho các buổi ôn luyện hiệu quả hôm nay. Khám phá kho tài liệu và đề thi bám sát kỳ thi của bạn.
              </p>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 gap-3 sm:min-w-[300px]">
              <button
                type="button"
                onClick={() => setShowDailyStreakModal(true)}
                className="rounded-2xl border border-amber-500/30 bg-amber-500/10 dark:bg-amber-500/15 p-3.5 shadow-sm text-left hover:scale-[1.03] active:scale-95 transition cursor-pointer group"
                title="Bấm để mở Lịch nhận quà & Giữ chuỗi học tập"
              >
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  <span className="flex items-center gap-1.5">
                    <Flame className="h-4 w-4 text-amber-500" /> Chuỗi học tập
                  </span>
                  <span className="text-[10px] font-black text-amber-700 dark:text-amber-300 underline group-hover:scale-105 transition">
                    Nhận SC →
                  </span>
                </div>
                <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                  {streakDays} ngày
                </p>
              </button>

              <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white/80 dark:bg-slate-800/80 p-3.5 shadow-sm">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  <Crown className="h-4 w-4" /> Trạng thái
                </div>
                <p className="mt-1 text-lg font-black truncate" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                  {vipPlanName}
                </p>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                  {vipLabel}
                </p>
              </div>
            </div>
          </div>

          {/* 3 Metric Cards */}
          <div className="relative mt-6 grid gap-3.5 sm:grid-cols-3">
            <Link
              href="/new-sen-ground?tab=history"
              className="rounded-2xl border border-black/10 dark:border-white/10 bg-amber-500/10 dark:bg-amber-500/15 p-4 transition hover:scale-[1.02] cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">Đề thi đã hoàn thành</p>
                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 group-hover:underline">Xem lịch sử →</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <strong className="text-3xl font-black" style={{ fontFamily: 'var(--font-newdash-heading)' }}>{submissionCount}</strong>
                <BadgeCheck className="h-7 w-7 text-amber-600 dark:text-amber-400 opacity-80" />
              </div>
            </Link>
            <Link
              href="/new-announcement"
              className="rounded-2xl border border-black/10 dark:border-white/10 bg-teal-500/10 dark:bg-teal-500/15 p-4 transition hover:scale-[1.02] cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">Thông báo mới</p>
                <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 group-hover:underline">Xem bản tin →</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <strong className="text-3xl font-black" style={{ fontFamily: 'var(--font-newdash-heading)' }}>{activeAnnouncements}</strong>
                <Star className="h-7 w-7 text-teal-600 dark:text-teal-400 opacity-80" />
              </div>
            </Link>
            <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-indigo-500/10 dark:bg-indigo-500/15 p-4 transition hover:scale-[1.01]">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-300">Chỉ số tập trung (Focus)</p>
              <div className="mt-2 flex items-center justify-between">
                <strong className="text-3xl font-black" style={{ fontFamily: 'var(--font-newdash-heading)' }}>{focusScore}%</strong>
                <TrendingUp className="h-7 w-7 text-indigo-600 dark:text-indigo-400 opacity-80" />
              </div>
            </div>
          </div>
        </div>

        {/* BANNER QUẢNG CÁO GÓI VIP CHO NGƯỜI DÙNG MIỄN PHÍ */}
        {!isVipUser && (
          <div className="relative mt-6 overflow-hidden rounded-[28px] border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-yellow-500/5 to-rose-500/10 bg-white/95 dark:bg-slate-900/95 p-6 shadow-sm">
            <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full pointer-events-none opacity-30 bg-[radial-gradient(circle,rgba(245,158,11,0.3)_0%,transparent_70%)]" />
            <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-amber-500 text-black shadow-sm">
                    <Crown className="h-3.5 w-3.5 fill-black" /> Đặc Quyền Sen VIP
                  </span>
                  <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                    Bứt phá điểm số cùng SenExam
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                  Nâng Cấp VIP — Mở Khóa Toàn Diện Hệ Thống
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed" style={{ fontFamily: 'var(--font-newdash-body)' }}>
                  • Mở khóa 100% kho đề khảo thí đặc quyền & Đề thi thử đại học chuẩn Bộ GD&ĐT<br/>
                  • Không giới hạn lượt hỏi đáp và giải chi tiết từng bước cùng Trợ lý Sen AI 24/7<br/>
                  • Tải đề thi PDF & Bản thi bảo mật SEB tốc độ cao • Tặng ngay 50 SC vào ví Sen khi đăng ký!
                </p>
              </div>

              <div className="shrink-0 flex items-center gap-3">
                <Link
                  href="/new-pay?tab=vip"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-500/25 hover:scale-105 active:scale-95 transition"
                >
                  <Sparkles className="h-4 w-4" /> Nâng Cấp VIP Ngay
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* SENAI STUDIO WORKSPACE CHO THÀNH VIÊN SENAI ULTRA / SEN MAX */}
        {canUseSenAiStudio && dashboardStudioEnabled && (
          <div className="mt-6">
            <DeferredSection minHeight={260}>
              <DashboardSenAiStudio
                userId={userId}
                tierLabel={senaiTierLabel}
                effectiveTier={effectiveSenaiTier}
                remainingQuestions={remainingSenaiQuestions}
                dailyLimit={effectiveDailyLimit}
                onQuotaUpdated={() => {
                  fetchSenaiQuota().then((q) => {
                    if (q && typeof q.used === 'number') setSenaiQuotaUsed(q.used)
                    if (q && typeof q.limit === 'number') setSenaiQuotaLimit(q.limit)
                  })
                }}
              />
            </DeferredSection>
          </div>
        )}

        {/* 2-Column Main Layout */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_400px]">
          
          {/* CỘT TRÁI: Playground Điều Hướng Tính Năng */}
          <div className="rounded-[28px] border border-black/10 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                  Không gian học tập & Tính năng
                </h2>
                <p className="text-sm text-[#4B5563] dark:text-slate-300" style={{ fontFamily: 'var(--font-newdash-body)' }}>
                  Tìm nhanh phòng thi, tài liệu hoặc công cụ luyện tập mong muốn.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Compass className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280] dark:text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm: thi thử, thư viện, AI..."
                  className="h-10 w-full rounded-xl border border-black/10 dark:border-white/15 bg-white/90 dark:bg-slate-800/90 pl-9 pr-3 text-sm outline-none transition focus:border-amber-500 dark:focus:border-amber-400"
                />
              </div>
            </div>

            {/* CÁC PHẦN CHIA NGANG (VẼ ĐƯỜNG CHIA NGHỆ THUẬT, ICON TRONG GIỮ NGUYÊN BẢN KHÔNG BETA) */}
            <div className="mt-4 space-y-6">
              {ACTION_CATEGORIES.filter((c) => c.key !== 'all').map((cat, catIdx) => {
                const groupItems = displayActions.filter((a) => a.category === cat.key)
                if (groupItems.length === 0) return null

                // Màu đường nét vẽ chia nghệ thuật cho từng phân hệ
                const catTheme =
                  cat.key === 'study'
                    ? { line: 'from-emerald-500/50 via-emerald-500/20 to-transparent', badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' }
                    : cat.key === 'math_exam'
                    ? { line: 'from-sky-500/50 via-sky-500/20 to-transparent', badge: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20' }
                    : cat.key === 'senai'
                    ? { line: 'from-purple-500/50 via-purple-500/20 to-transparent', badge: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20' }
                    : { line: 'from-rose-500/50 via-rose-500/20 to-transparent', badge: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20' }

                return (
                  <div
                    key={cat.key}
                    className="space-y-3"
                    style={catIdx > 0 ? { contentVisibility: 'auto', containIntrinsicSize: 'auto 320px' } : undefined}
                  >
                    {/* VẼ ĐƯỜNG CHIA PHÂN HỆ NGHỆ THUẬT */}
                    <div className="relative flex items-center gap-3 pt-3 pb-1">
                      <div className="flex items-center gap-2.5 rounded-2xl border border-black/10 dark:border-white/10 bg-white/90 dark:bg-slate-800/90 px-3.5 py-1.5 shadow-xs">
                        <span className="text-lg">{cat.icon}</span>
                        <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                          {cat.label}
                        </h3>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${catTheme.badge}`}>
                          {groupItems.length}
                        </span>
                      </div>
                      {/* Đường kẻ chia nghệ thuật kéo dài sang ngang */}
                      <div className={`flex-1 h-0.5 rounded-full bg-gradient-to-r ${catTheme.line}`} />
                    </div>

                    {/* CÁC THẺ TÍNH NĂNG GIỮ NGUYÊN ICON VÀ CARD NHƯ BẢN KHÔNG BETA */}
                    <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
                      {groupItems.map((item) => {
                        const Icon = item.icon
                        const isExternal = item.href.startsWith('http')
                        const Wrapper = isExternal ? 'a' : Link
                        const extraProps = isExternal
                          ? { target: '_blank', rel: 'noopener noreferrer' }
                          : { prefetch: false }

                        return (
                          <Wrapper
                            key={item.key}
                            href={item.href}
                            className="newdash-card group relative overflow-hidden rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-slate-800 p-4"
                            {...extraProps}
                          >
                            {/* Dải gradient nhận diện trên đỉnh thẻ */}
                            <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${item.tone}`} />

                            <div className="flex items-start justify-between gap-3">
                              {/* Icon giữ nguyên như bản không beta */}
                              <span className="rounded-xl border border-black/10 dark:border-white/10 bg-white/90 dark:bg-slate-700/80 p-2.5 shadow-sm group-hover:scale-105 transition-transform">
                                <Icon className="h-5 w-5 text-[#111827] dark:text-white" />
                              </span>

                              <div className="flex items-center gap-1.5">
                                {item.badge && (
                                  <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                    {item.badge}
                                  </span>
                                )}
                                <ArrowRight className="h-4 w-4 text-[#6B7280] dark:text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                              </div>
                            </div>

                            <h3 className="mt-3 text-base sm:text-lg font-black leading-tight text-slate-900 dark:text-white" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                              {item.title}
                            </h3>
                            {item.subtitle && (
                              <p className="text-[11px] font-bold text-blue-600 dark:text-blue-400">
                                {item.subtitle}
                              </p>
                            )}
                            <p className="mt-1 text-xs leading-relaxed text-[#4B5563] dark:text-slate-300 font-medium" style={{ fontFamily: 'var(--font-newdash-body)' }}>
                              {item.description}
                            </p>
                            {item.key === 'vnu-portal' && portalStats && (
                              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                                <span className="rounded-full bg-[#DCFCE7] text-[#14532D] px-2 py-0.5 border border-[#86EFAC]">
                                  {portalStats.courseCount} môn học
                                </span>
                                {portalStats.progressPercent !== null && (
                                  <span className="rounded-full bg-[#F4F7F5] text-[#166534] px-2 py-0.5 border border-[#E2E8E4]">
                                    Tiến độ: {portalStats.progressPercent}%
                                  </span>
                                )}
                              </div>
                            )}
                            {item.key === 'dhqghn-dashboard' && vnuStats && (
                              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                                <span className="rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-300 px-2 py-0.5 border border-blue-500/20">
                                  {vnuStats.publishedCount} học phần đã xuất bản
                                </span>
                                {vnuStats.progressPercent !== null && (
                                  <span className="rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 border border-emerald-500/20">
                                    Tiến độ: {vnuStats.progressPercent}%
                                  </span>
                                )}
                              </div>
                            )}
                            {item.ctaLabel && (
                              <div className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-blue-600 dark:text-blue-400">
                                <span>{item.ctaLabel}</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                              </div>
                            )}
                          </Wrapper>
                        )
                      })}
                    </div>
                  </div>
                )
              })}

              {displayActions.length === 0 && (
                <div className="rounded-2xl border border-dashed border-black/20 dark:border-white/20 bg-white/50 dark:bg-slate-800/50 p-6 text-center text-sm text-[#4B5563] dark:text-slate-400 font-bold">
                  Không tìm thấy tính năng nào khớp với từ khoá &quot;{query}&quot;. Vui lòng thử từ khoá khác!
                </div>
              )}
            </div>
          </div>

          {/* CỘT PHẢI: Tab Thông Tin Cá Nhân, Ví Sen, Sen VIP, Cài Đặt & Liên Kết Google */}
          <aside className="space-y-5">
            
            {/* Card 1: Thông tin cá nhân & Ví Sen / VIP */}
            <div className="rounded-[28px] border border-black/10 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-4">
                <Link href="/new-profile" className="flex items-center gap-3 group transition">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 to-rose-500 text-white shadow-md transition group-hover:scale-105">
                    <User className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-black text-lg leading-tight group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                      {fullName}
                    </h3>
                    <p className="text-xs text-[#6B7280] dark:text-slate-400 truncate max-w-[170px]">{userEmail}</p>
                  </div>
                </Link>
                <Link
                  href="/new-profile"
                  className="rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 transition"
                >
                  {userRole === 'admin' ? 'Quản trị' : userRole === 'teacher' ? 'Giáo viên' : 'Học sinh'}
                </Link>
              </div>

              {/* Thông tin trường lớp */}
              <div className="mt-3.5 space-y-2 text-xs text-[#4B5563] dark:text-slate-300">
                {school && (
                  <div className="flex items-center gap-2">
                    <School className="h-4 w-4 text-indigo-500 shrink-0" />
                    <span className="truncate">Trường: <strong>{school}</strong></span>
                  </div>
                )}
                {province && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-rose-500 shrink-0" />
                    <span>Tỉnh/Thành: <strong>{province}</strong></span>
                  </div>
                )}
                {targetExams.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    <span className="text-[11px] font-bold text-[#6B7280] dark:text-slate-400">Mục tiêu:</span>
                    {targetExams.map((ex) => (
                      <span key={ex} className="rounded-lg bg-black/5 dark:bg-white/10 px-2 py-0.5 text-[10px] font-bold">
                        {ex}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* 3 Nút Hành Động Nhanh: Ví Sen, Sen VIP & SenAI Quota */}
              <div className="mt-4 grid grid-cols-3 gap-2 pt-3 border-t border-black/10 dark:border-white/10">
                <Link
                  href="/new-pay?tab=wallet"
                  className="flex flex-col justify-between rounded-2xl border border-amber-500/20 bg-amber-500/10 dark:bg-amber-500/15 p-2.5 transition hover:scale-[1.02] group"
                >
                  <div className="flex items-center justify-between text-amber-700 dark:text-amber-300">
                    <CreditCard className="h-4 w-4 text-amber-500" />
                    <span className="text-[9px] font-bold uppercase tracking-wider">Ví Sen</span>
                  </div>
                  <div className="mt-2">
                    <strong className="text-sm font-black text-amber-900 dark:text-amber-200 block truncate" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                      {senCash.toLocaleString('vi-VN')} SC
                    </strong>
                    <span className="text-[9px] font-bold text-amber-600 dark:text-amber-400 group-hover:underline">
                      Nạp thêm →
                    </span>
                  </div>
                </Link>

                <Link
                  href="/new-pay?tab=vip"
                  className="flex flex-col justify-between rounded-2xl border border-rose-500/20 bg-rose-500/10 dark:bg-rose-500/15 p-2.5 transition hover:scale-[1.02] group"
                >
                  <div className="flex items-center justify-between text-rose-700 dark:text-rose-300">
                    <Crown className="h-4 w-4 text-rose-500" />
                    <span className="text-[9px] font-bold uppercase tracking-wider">Sen VIP</span>
                  </div>
                  <div className="mt-2">
                    <strong className="text-sm font-black text-rose-900 dark:text-rose-200 block truncate" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                      {isVipUser ? vipPlanName : 'Miễn phí'}
                    </strong>
                    <span className="text-[9px] font-bold text-rose-600 dark:text-rose-400 group-hover:underline truncate block">
                      {isVipUser ? 'Quản lý →' : 'Nâng cấp →'}
                    </span>
                  </div>
                </Link>

                <Link
                  href="/new-pay?tab=quota"
                  className="flex flex-col justify-between rounded-2xl border border-purple-500/20 bg-purple-500/10 dark:bg-purple-500/15 p-2.5 transition hover:scale-[1.02] group"
                >
                  <div className="flex items-center justify-between text-purple-700 dark:text-purple-300">
                    <Brain className="h-4 w-4 text-purple-500" />
                    <span className="text-[9px] font-bold uppercase tracking-wider">SenAI</span>
                  </div>
                  <div className="mt-2">
                    <strong className="text-sm font-black text-purple-900 dark:text-purple-200 block truncate" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                      {remainingSenaiQuestions}/{effectiveDailyLimit} câu
                    </strong>
                    <span className="text-[9px] font-bold text-purple-600 dark:text-purple-400 group-hover:underline truncate block">
                      {senaiTierLabel} →
                    </span>
                  </div>
                </Link>
              </div>

              {/* Lối tắt: Tạo đề, Khảo thí và Lịch sử làm bài & Hồ sơ */}
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Link
                  href="/new-sen-ground"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 py-2 px-2.5 text-[11px] font-bold transition hover:bg-indigo-500/20 text-center"
                >
                  <Rocket className="h-3.5 w-3.5 text-indigo-500" /> Tạo đề, Khảo thí & Lịch sử
                </Link>
                <Link
                  href="/new-profile"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 py-2 px-2.5 text-[11px] font-bold transition hover:bg-black/10 dark:hover:bg-white/10 text-center"
                >
                  <User className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" /> Hồ sơ
                </Link>
              </div>
            </div>

            {/* Card Chuỗi Học Tập Bền Bỉ: Đặt giữa Hồ sơ và Liên kết Google */}
            <div className="rounded-[28px] border border-amber-500/25 bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-pink-500/10 dark:from-amber-500/15 dark:via-orange-500/10 dark:to-pink-500/15 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 to-rose-500 text-white shadow-md">
                    <Flame className="h-5 w-5 fill-white" />
                  </div>
                  <div>
                    <h3 className="font-black text-sm text-slate-900 dark:text-white" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                      Chuỗi Học Tập Bền Bỉ
                    </h3>
                    <p className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">
                      Duy trì phong độ mỗi ngày
                    </p>
                  </div>
                </div>
                <span className="text-xl font-black text-amber-900 dark:text-amber-200" style={{ fontFamily: 'var(--font-newdash-heading)' }}>
                  {streakDays} ngày 🔥
                </span>
              </div>

              <p className="mt-2.5 text-xs text-[#4B5563] dark:text-slate-300 leading-relaxed font-medium">
                {streakDays >= 7
                  ? 'Tuyệt vời! Bạn đang duy trì chuỗi học tập rất đều đặn. Tiếp tục làm đề để nhận quà SenCash nhé!'
                  : 'Điểm danh và làm bài thi mỗi ngày để tích lũy chuỗi học tập và nhận thưởng SenCash miễn phí.'}
              </p>

              <div className="mt-3.5">
                <button
                  type="button"
                  onClick={() => setShowDailyStreakModal(true)}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 via-rose-500 to-indigo-600 text-white px-3 py-2 text-xs font-black shadow-md hover:opacity-95 active:scale-95 transition cursor-pointer"
                >
                  <Gift className="h-3.5 w-3.5" /> Điểm Danh & Nhận Quà SC
                </button>
              </div>
            </div>

            {/* Card 2: Liên kết tài khoản Google */}
            <div className="rounded-[28px] border border-black/10 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <svg className="h-5 w-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  <h3 className="font-bold text-sm">Tài khoản Google</h3>
                </div>
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${linkedGoogle ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' : 'bg-slate-500/10 text-slate-600 dark:text-slate-400'}`}>
                  {linkedGoogle ? '✓ Đã liên kết' : 'Chưa liên kết'}
                </span>
              </div>

              <p className="mt-2 text-xs text-[#4B5563] dark:text-slate-300 leading-relaxed">
                {linkedGoogle
                  ? 'Tài khoản của bạn đã được kết nối an toàn với Google. Bạn có thể đăng nhập 1-chạm bất cứ lúc nào.'
                  : 'Liên kết với Google giúp bạn đăng nhập nhanh chóng chỉ với 1 click, không lo quên mật khẩu.'}
              </p>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleLinkGoogle}
                  disabled={googleLinkingLoading || linkedGoogle}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-white dark:bg-slate-800 border border-black/15 dark:border-white/15 px-3 py-2 text-xs font-bold text-[#1A1A1A] dark:text-white shadow-sm transition hover:bg-black/5 disabled:opacity-50"
                >
                  {googleLinkingLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : linkedGoogle ? 'Đã liên kết thành công' : 'Liên kết tài khoản Google'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowGoogleGuide(!showGoogleGuide)}
                  aria-label="Xem lợi ích bảo mật khi liên kết tài khoản Google"
                  title="Xem thông tin bảo mật & lợi ích"
                  className="rounded-xl border border-black/15 dark:border-white/15 bg-black/5 dark:bg-white/5 p-2 text-xs font-bold transition hover:bg-black/10 min-h-[40px] min-w-[40px] flex items-center justify-center"
                >
                  <HelpCircle className="h-4 w-4" />
                </button>
              </div>

              {/* Hướng Dẫn & Thông Tin Dành Cho Học Sinh */}
              {showGoogleGuide && (
                <div className="mt-3 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-3.5 text-xs text-[#4B5563] dark:text-slate-300 space-y-2 animate-in fade-in zoom-in-95">
                  <p className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-amber-500" /> Lợi ích khi liên kết Google:
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] leading-relaxed">
                    <li>Đăng nhập tức thì 1-chạm không cần nhập mật khẩu.</li>
                    <li>Bảo mật tài khoản 2 lớp chuẩn Google Security.</li>
                    <li>Tự động đồng bộ tiến độ học tập và bài thi trên mọi thiết bị.</li>
                  </ul>
                </div>
              )}
            </div>

            {/* Card Cài Đặt Sen 2FA Nằm Dưới Liên Kết Google */}
            <div className="rounded-[28px] border border-black/10 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-emerald-500" />
                  <h3 className="font-bold text-sm">Bảo mật Sen 2FA (Authenticator)</h3>
                </div>
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${hasMfaEnrolled ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' : 'bg-slate-500/10 text-slate-600 dark:text-slate-400'}`}>
                  {hasMfaEnrolled ? '✓ Đã kích hoạt' : 'Chưa kích hoạt'}
                </span>
              </div>

              <p className="mt-2 text-xs text-[#4B5563] dark:text-slate-300 leading-relaxed">
                {hasMfaEnrolled
                  ? 'Tài khoản của bạn đã được bảo vệ tối cao bằng mã xác thực 2 bước TOTP. Ngăn chặn 100% rủi ro lộ mật khẩu.'
                  : 'Kích hoạt Sen 2FA với Google Authenticator hoặc Microsoft Authenticator để bảo vệ tài khoản và kết quả thi cử.'}
              </p>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleMfa}
                  disabled={mfaLoading}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-white dark:bg-slate-800 border border-black/15 dark:border-white/15 px-3 py-2 text-xs font-bold text-[#1A1A1A] dark:text-white shadow-sm transition hover:bg-black/5 disabled:opacity-50"
                >
                  {mfaLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : hasMfaEnrolled ? 'Quản lý / Tắt Sen 2FA' : 'Kích hoạt Sen 2FA ngay'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowMfaGuide(!showMfaGuide)}
                  aria-label="Xem lợi ích bảo mật Sen 2FA"
                  title="Xem thông tin bảo mật & lợi ích"
                  className="rounded-xl border border-black/15 dark:border-white/15 bg-black/5 dark:bg-white/5 p-2 text-xs font-bold transition hover:bg-black/10 min-h-[40px] min-w-[40px] flex items-center justify-center"
                >
                  <HelpCircle className="h-4 w-4" />
                </button>
              </div>

              {showMfaGuide && (
                <div className="mt-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 text-xs text-[#4B5563] dark:text-slate-300 space-y-2 animate-in fade-in zoom-in-95">
                  <p className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-500" /> Chuẩn bảo mật Sen 2FA:
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] leading-relaxed">
                    <li>Mã xác thực 6 số đổi liên tục mỗi 30 giây theo tiêu chuẩn RFC 6238 TOTP.</li>
                    <li>Hoạt động offline ngay cả khi không có kết nối Internet trên điện thoại.</li>
                    <li>Được khuyến nghị cho tất cả học sinh và giáo viên tham gia thi trực tuyến.</li>
                  </ul>
                </div>
              )}
            </div>

            {/* Card 2.5: Thẻ Đổi Mật Khẩu Riêng Biệt (Dưới 2FA, Bảo Mật Cao Cấp) */}
            <DeferredSection minHeight={76}>
              <SecurePasswordChangeCard userEmail={userEmail} isDark={isDark} defaultCollapsed={true} />
            </DeferredSection>

            {/* Card 3: Cài đặt hệ thống & Tiện ích Web */}
            <div className="rounded-[28px] border border-black/10 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <Settings className="h-4 w-4 text-amber-500" /> Cài đặt & Tiện ích Web
                </h3>
                {savingSettings && <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500" />}
              </div>

              {/* Chế độ Sáng / Tối */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold">Chế độ hiển thị:</p>
                  <p className="text-[11px] text-[#6B7280] dark:text-slate-400">Tuỳ chỉnh giao diện sáng hoặc tối</p>
                </div>
                <button
                  type="button"
                  onClick={toggleDarkMode}
                  aria-label={isDark ? 'Bật giao diện sáng' : 'Bật giao diện tối'}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/15 bg-black/5 dark:bg-white/5 px-3 py-1.5 text-xs font-bold transition hover:bg-black/10"
                >
                  {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-500" />}
                  {isDark ? 'Giao diện Tối' : 'Giao diện Sáng'}
                </button>
              </div>

              {/* Chế độ Siêu Mượt & Tiết Kiệm Pin (Eco Mode) */}
              <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10">
                <div className="pr-2">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-bold">Siêu Mượt & Tiết Kiệm Pin:</p>
                    <span className="rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.2 text-[9px] font-black uppercase">
                      Tối giản
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6B7280] dark:text-slate-400">
                    Ít trong suốt hơn để giảm tải GPU, tiết kiệm pin và tránh nóng máy khi chạy ngầm
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleEcoMode}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition shrink-0 ${
                    isEcoMode
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shadow-xs'
                      : 'border-black/10 dark:border-white/15 bg-black/5 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-black/10'
                  }`}
                >
                  <Zap className={`h-3.5 w-3.5 ${isEcoMode ? 'text-emerald-500 fill-emerald-500' : 'text-slate-400'}`} />
                  <span>{isEcoMode ? 'Đang Bật' : 'Đang Tắt'}</span>
                </button>
              </div>

              {/* Tắt / Bật SenAI Bong bóng chat */}
              <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10">
                <div className="pr-2">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-bold">SenAI Bong bóng chat:</p>
                    <span className={`rounded-full px-1.5 py-0.2 text-[9px] font-black uppercase ${
                      chatBubbleEnabled 
                        ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400' 
                        : 'bg-slate-500/15 text-slate-500 dark:text-slate-400'
                    }`}>
                      {chatBubbleEnabled ? 'Đang hiện' : 'Đã ẩn'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6B7280] dark:text-slate-400">
                    Ẩn hoặc hiện biểu tượng trợ lý SenAI nổi ở góc dưới màn hình
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleChatBubble}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition shrink-0 ${
                    chatBubbleEnabled
                      ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'border-black/10 dark:border-white/15 bg-black/5 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-black/10'
                  }`}
                >
                  <MessageCircle className={`h-3.5 w-3.5 ${chatBubbleEnabled ? 'text-indigo-500' : 'text-slate-400'}`} />
                  <span>{chatBubbleEnabled ? 'Đang Bật' : 'Đang Tắt'}</span>
                </button>
              </div>

              {/* Bật / Tắt SenAI Studio Ngoài Dashboard (Chỉ hiện nếu có quyền SenAI Studio) */}
              {canUseSenAiStudio && (
                <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10">
                  <div className="pr-2">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold">SenAI Studio Dashboard:</p>
                      <span className={`rounded-full px-1.5 py-0.2 text-[9px] font-black uppercase ${
                        dashboardStudioEnabled 
                          ? 'bg-purple-500/15 text-purple-600 dark:text-purple-400' 
                          : 'bg-slate-500/15 text-slate-500 dark:text-slate-400'
                      }`}>
                        {dashboardStudioEnabled ? 'Đang mở' : 'Đã ẩn'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B7280] dark:text-slate-400">
                      Hiển thị xưởng hỏi bài SenAI Studio nhanh ngay tại trang Dashboard chính
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={toggleDashboardStudio}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition shrink-0 ${
                      dashboardStudioEnabled
                        ? 'border-purple-500/40 bg-purple-500/15 text-purple-600 dark:text-purple-400 shadow-xs'
                        : 'border-black/10 dark:border-white/15 bg-black/5 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-black/10'
                    }`}
                  >
                    <Sparkles className={`h-3.5 w-3.5 ${dashboardStudioEnabled ? 'text-purple-500' : 'text-slate-400'}`} />
                    <span>{dashboardStudioEnabled ? 'Đang Bật' : 'Đang Tắt'}</span>
                  </button>
                </div>
              )}

              {/* Phiên bản hệ thống web (thế chỗ cho đổi mật khẩu cũ) */}
              <div className="pt-2 border-t border-black/10 dark:border-white/10 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">Phiên bản Web:</p>
                    <span className="rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.2 text-[9px] font-black uppercase">
                      Build
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6B7280] dark:text-slate-400">
                    Nhấn vào số phiên bản để xem nhật ký cập nhật
                  </p>
                </div>
                <ExamVersionButton version={APP_VERSION} className="font-mono text-xs font-black px-2.5 py-1.5 rounded-xl border border-black/10 dark:border-white/15 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-slate-800 dark:text-slate-200 transition-all cursor-pointer shadow-xs active:scale-95 select-all" />
              </div>

              {/* Nút truy cập FEPN & SEB trên phiên bản web */}
              <div className="pt-2 border-t border-black/10 dark:border-white/10 space-y-1.5">
                <p className="text-xs font-bold text-slate-900 dark:text-white">Truy cập hệ thống mở rộng:</p>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/fepn-dashboard"
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-sky-500/25 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 py-2.5 text-xs font-bold transition shadow-xs text-center"
                  >
                    <BookOpen className="h-4 w-4 shrink-0" /> FEPN Web
                  </Link>
                  <Link
                    href="/seb-dashboard"
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-indigo-500/25 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 py-2.5 text-xs font-bold transition shadow-xs text-center"
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" /> SEB Web
                  </Link>
                </div>
              </div>

              {/* Nút Đăng xuất */}
              <div className="pt-2 border-t border-black/10 dark:border-white/10">
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Đăng xuất khỏi tài khoản"
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 py-2.5 text-xs font-bold transition border border-rose-500/20"
                >
                  <LogOut className="h-4 w-4" /> Đăng xuất khỏi tài khoản
                </button>
              </div>
            </div>
          </aside>
        </div>
        </div>
        )}
      </section>

      {/* Modal Điểm Danh Nhận SC & Giữ Chuỗi Học Tập */}
      {showDailyStreakModal && (
        <DailyStreakModal
          isOpen={showDailyStreakModal}
          onClose={() => setShowDailyStreakModal(false)}
          userId={userId}
          currentStreak={streakDays}
          senCashBalance={senCash}
          onRewardClaimed={(newBalance, newStreak) => {
            setSenCash(newBalance)
            setStreakDays(newStreak)
          }}
        />
      )}

      {/* Modal Bổ Sung Hồ Sơ Học Sinh (Nếu Chưa Có Trường/Lớp) */}
      {needsProfileCompletion && (
        <ProfileCompletionModal
          userId={userId}
          initialProfile={incompleteProfileData}
          onCompleted={() => setNeedsProfileCompletion(false)}
        />
      )}

      {/* Modal Kích Hoạt Sen 2FA (Authenticator TOTP) Trực Tiếp Trong Dashboard */}
      {showMfaEnrollModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-black/5 dark:border-white/10">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-black text-sm text-slate-900 dark:text-white">
                    Kích Hoạt Sen 2FA (Authenticator)
                  </h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Bảo mật 2 bước TOTP • Ngăn ngừa 100% rủi ro xâm nhập
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowMfaEnrollModal(false)
                  setMfaQrCode('')
                  setMfaSecret('')
                  setMfaSetupCode('')
                }}
                aria-label="Đóng cửa sổ"
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmMfaEnrollment} className="space-y-4">
              <div className="text-center space-y-2">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  1. Mở Google Authenticator trên điện thoại và quét mã QR:
                </p>
                <div className="p-3 bg-white rounded-2xl inline-block shadow-md border border-slate-200">
                  {mfaQrCode.startsWith('data:') ? (
                    <img src={mfaQrCode} alt="MFA QR Code" className="w-44 h-44 mx-auto" />
                  ) : (
                    <div
                      className="w-44 h-44 mx-auto [&>svg]:w-full [&>svg]:h-full"
                      dangerouslySetInnerHTML={{ __html: mfaQrCode }}
                    />
                  )}
                </div>

                {mfaSecret && (
                  <div className="pt-1 space-y-1">
                    <p className="text-[10px] text-slate-500">Hoặc nhập mã khóa bí mật thủ công:</p>
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-xs font-bold">
                      <span>{mfaSecret}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(mfaSecret)
                          setCopiedMfaSecret(true)
                          setTimeout(() => setCopiedMfaSecret(false), 2000)
                        }}
                        className="text-emerald-600 dark:text-emerald-400 hover:scale-110 transition cursor-pointer"
                        title="Sao chép"
                      >
                        {copiedMfaSecret ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block text-center">
                  2. Nhập mã xác thực 6 chữ số từ ứng dụng:
                </label>
                <input
                  type="text"
                  maxLength={6}
                  inputMode="numeric"
                  placeholder="••••••"
                  value={mfaSetupCode}
                  onChange={(e) => setMfaSetupCode(e.target.value.replace(/[^0-9]/g, ''))}
                  className="w-full text-center tracking-[0.4em] font-mono text-xl font-black py-2.5 rounded-xl border border-black/10 dark:border-white/15 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowMfaEnrollModal(false)}
                  aria-label="Hủy thiết lập bảo mật 2 lớp"
                  className="flex-1 py-2.5 rounded-xl border border-black/10 dark:border-white/15 text-xs font-bold hover:bg-black/5 transition cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={mfaLoading || mfaSetupCode.trim().length !== 6}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {mfaLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                  <span>Xác Nhận & Bật</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}

const emptySubscribe = () => () => {}
function useIsClient() {
  return useSyncExternalStore(emptySubscribe, () => true, () => false)
}

export default function NewDashboardPage() {
  const isClient = useIsClient()

  if (!isClient) {
    return (
      <ModernLoading
        title="SenExam Dashboard"
        subtitle="Đang kết nối hệ thống & khởi tạo phiên làm việc..."
      />
    )
  }

  return <NewDashboardContent />
}