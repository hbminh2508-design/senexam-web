export type PortalAdminRole = 'student' | 'editor' | 'admin' | 'super_admin'

export interface FepnUtilityConfig {
  id: string
  label: string
  href: string
  icon: string
  description: string
  category: 'academic' | 'community' | 'utility' | 'management'
  enabled: boolean
  sortOrder: number
  requiresAdmin?: boolean
}

export interface PortalGradeItemInput {
  id: string
  categoryId: string | null
  score: number | null
  maxScore: number
  isGraded: boolean
  sourceType: 'senexam_practice' | 'senexam_exam' | 'manual' | 'what_if' | 'official'
}

export interface PortalGradeCategoryInput {
  id: string
  name: string
  weight: number // percentage 0..100
}

export const PORTAL_COLORS = {
  primaryDark: '#14532D',
  primary: '#166534',
  primaryLight: '#DCFCE7',
  accent: '#15803D',
  background: '#FFFFFF',
  surface: '#F4F7F5',
  textPrimary: '#1F2937',
  textSecondary: '#64748B',
  border: '#E2E8E4',
  danger: '#DC2626',
  warning: '#D97706',
} as const

export const COURSE_COLOR_SWATCHES = [
  '#166534', // VNU Green
  '#15803D', // Emerald Forest
  '#0F766E', // Deep Teal
  '#1D4ED8', // Academic Blue
  '#4338CA', // Indigo
  '#B45309', // Amber
  '#BE123C', // Rose
  '#475569', // Slate
] as const

export const DEFAULT_FEPN_UTILITIES: FepnUtilityConfig[] = [
  {
    id: 'fepn-community',
    label: 'Cộng đồng FEPN',
    href: '/cong-dong',
    icon: 'users',
    description: 'Bảng tin cộng đồng, trao đổi size áo và thông báo sinh viên FEPN.',
    category: 'community',
    enabled: true,
    sortOrder: 1,
  },
  {
    id: 'fepn-materials',
    label: 'Kho môn học & tài liệu',
    href: '/portal/courses',
    icon: 'folder',
    description: 'Toàn bộ môn học, slide bài giảng, video và tài liệu FEPN tích hợp native trong VNU Portal.',
    category: 'academic',
    enabled: true,
    sortOrder: 2,
  },
  {
    id: 'fepn-schedule',
    label: 'Lịch học & Lịch thi',
    href: '/portal/calendar',
    icon: 'calendar',
    description: 'Quản lý lịch học, lịch thi và hạn nộp bài ngay trong VNU Portal.',
    category: 'utility',
    enabled: true,
    sortOrder: 3,
  },
  {
    id: 'fepn-gpa',
    label: 'Tính điểm GPA/CPA',
    href: '/fepn-gpa',
    icon: 'calculator',
    description: 'Công cụ tính điểm trung bình học kỳ và tích lũy theo tín chỉ.',
    category: 'utility',
    enabled: true,
    sortOrder: 4,
  },
  {
    id: 'dhqghn-hub',
    label: 'Tài liệu ĐHQGHN',
    href: '/dhqghn-dashboard',
    icon: 'book',
    description: 'Lý thuyết trọng tâm, luyện tập và thư viện pháp luật đại cương.',
    category: 'academic',
    enabled: true,
    sortOrder: 5,
  },
  {
    id: 'fepn-class-fund',
    label: 'Nộp quỹ lớp',
    href: '/nopquylop',
    icon: 'wallet',
    description: 'Quản lý quỹ lớp, OCR hóa đơn và thanh toán VietQR.',
    category: 'management',
    enabled: true,
    sortOrder: 6,
  },
  {
    id: 'fepn-elections',
    label: 'Bầu cử FEPN',
    href: '/baucu',
    icon: 'vote',
    description: 'Cổng tranh cử, bỏ phiếu bảo mật và tổng kết kết quả.',
    category: 'community',
    enabled: true,
    sortOrder: 7,
  },
  {
    id: 'fepn-recap',
    label: 'Recap học tập',
    href: '/fepn-recap',
    icon: 'sparkles',
    description: 'Tổng kết hành trình và thành tích học tập FEPN.',
    category: 'utility',
    enabled: true,
    sortOrder: 8,
  },
  {
    id: 'fepn-gift',
    label: 'Quà tặng FEPN',
    href: '/fepn-gift',
    icon: 'gift',
    description: 'Sự kiện tri ân và nhận quà dành cho sinh viên.',
    category: 'community',
    enabled: true,
    sortOrder: 9,
  },
  {
    id: 'fepn-freshmen',
    label: 'Cổng Tân sinh viên',
    href: '/tsv-fepn',
    icon: 'graduation',
    description: 'Hướng dẫn nhập học, lộ trình và tiện ích cho tân sinh viên.',
    category: 'academic',
    enabled: true,
    sortOrder: 10,
  },
  {
    id: 'portal-admin',
    label: 'Quản trị VNU Portal',
    href: '/portal-admin',
    icon: 'shield',
    description: 'Quản lý môn học, tài liệu, phân quyền và đồng bộ dữ liệu (chỉ dành cho Admin).',
    category: 'management',
    enabled: true,
    sortOrder: 11,
    requiresAdmin: true,
  },
]

/**
 * Checks whether an email strictly belongs to `@vnu.edu.vn`.
 * Rejects lookalike domains (e.g., `fakevnu.edu.vn`, `vnu.edu.vn.evil.com`).
 */
export function isExactVnuEmail(email?: string | null): boolean {
  if (!email || typeof email !== 'string') return false
  const normalized = email.trim().toLowerCase()
  const atIdx = normalized.lastIndexOf('@')
  if (atIdx <= 0 || atIdx !== normalized.indexOf('@')) return false
  const domain = normalized.slice(atIdx + 1)
  return domain === 'vnu.edu.vn'
}

/**
 * Verifies whether a Supabase user object is allowed to access VNU Portal as a student.
 * Strictly requires exact `@vnu.edu.vn` email AND confirmed email status.
 * Admin/collab roles granted separately via SenExam or portal_admin_roles also pass.
 */
export function isVerifiedVnuUser(
  user: {
    email?: string | null
    email_confirmed_at?: string | null
    confirmed_at?: string | null
  } | null | undefined,
  profileRole?: string | null,
  portalRole?: string | null
): boolean {
  if (!user) return false
  const pRole = String(profileRole || '').trim().toLowerCase()
  const vRole = String(portalRole || '').trim().toLowerCase()
  if (['admin', 'super_admin', 'collab'].includes(pRole)) return true
  if (['editor', 'admin', 'super_admin'].includes(vRole)) return true

  const isConfirmed = Boolean(user.email_confirmed_at || user.confirmed_at)
  return isConfirmed && isExactVnuEmail(user.email)
}

export function portalRoleRank(role?: string | null): number {
  switch (String(role || '').toLowerCase().trim()) {
    case 'super_admin':
      return 4
    case 'admin':
      return 3
    case 'editor':
      return 2
    default:
      return 1
  }
}

export function hasPortalMinRole(actual: string | null | undefined, required: PortalAdminRole): boolean {
  return portalRoleRank(actual) >= portalRoleRank(required)
}

/**
 * Computes weighted and simple average grades while strictly ignoring ungraded items.
 * Never treats ungraded items as 0.
 */
export function computeWeightedGrade(
  items: PortalGradeItemInput[],
  categories: PortalGradeCategoryInput[] = []
): {
  gradedCount: number
  ungradedCount: number
  simpleAverage10: number | null
  weightedScore10: number | null
  totalConfiguredWeight: number
  effectiveWeight: number
  categoryBreakdown: Array<{
    id: string
    name: string
    weight: number
    gradedCount: number
    average10: number | null
    contribution: number | null
  }>
} {
  const validItems = (items || []).filter(
    (item) => item.isGraded && item.score !== null && Number.isFinite(item.score) && item.maxScore > 0
  )
  const ungradedCount = (items || []).length - validItems.length

  const simpleAverage10 =
    validItems.length > 0
      ? Number(
          (
            validItems.reduce((sum, item) => sum + (Number(item.score) / item.maxScore) * 10, 0) /
            validItems.length
          ).toFixed(2)
        )
      : null

  const totalConfiguredWeight = categories.reduce((sum, c) => sum + Math.max(0, Number(c.weight) || 0), 0)

  if (categories.length === 0) {
    return {
      gradedCount: validItems.length,
      ungradedCount,
      simpleAverage10,
      weightedScore10: simpleAverage10,
      totalConfiguredWeight: 0,
      effectiveWeight: 0,
      categoryBreakdown: [],
    }
  }

  let effectiveWeight = 0
  let weightedAccumulator = 0

  const categoryBreakdown = categories.map((cat) => {
    const catWeight = Math.max(0, Number(cat.weight) || 0)
    const catItems = validItems.filter((item) => item.categoryId === cat.id)
    if (catItems.length === 0) {
      return {
        id: cat.id,
        name: cat.name,
        weight: catWeight,
        gradedCount: 0,
        average10: null,
        contribution: null,
      }
    }
    const avg10 =
      catItems.reduce((sum, item) => sum + (Number(item.score) / item.maxScore) * 10, 0) /
      catItems.length
    const roundedAvg = Number(avg10.toFixed(2))
    const contribution = Number(((avg10 * catWeight) / 100).toFixed(2))
    effectiveWeight += catWeight
    weightedAccumulator += avg10 * catWeight
    return {
      id: cat.id,
      name: cat.name,
      weight: catWeight,
      gradedCount: catItems.length,
      average10: roundedAvg,
      contribution,
    }
  })

  const weightedScore10 =
    effectiveWeight > 0 ? Number((weightedAccumulator / effectiveWeight).toFixed(2)) : null

  return {
    gradedCount: validItems.length,
    ungradedCount,
    simpleAverage10,
    weightedScore10,
    totalConfiguredWeight,
    effectiveWeight,
    categoryBreakdown,
  }
}

export function sanitizePortalUrl(raw: string | null | undefined): string {
  if (!raw || typeof raw !== 'string') return ''
  const trimmed = raw.trim()
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString()
  } catch {}
  return ''
}

export function getGradeSourceLabel(
  sourceType: PortalGradeItemInput['sourceType']
): { label: string; className: string } {
  switch (sourceType) {
    case 'senexam_exam':
      return { label: 'Kiểm tra SenExam', className: 'bg-[#DCFCE7] text-[#14532D] border-[#86EFAC]' }
    case 'senexam_practice':
      return { label: 'Luyện tập SenExam', className: 'bg-sky-50 text-sky-800 border-sky-200' }
    case 'manual':
      return { label: 'Điểm tự nhập', className: 'bg-slate-100 text-slate-700 border-slate-200' }
    case 'what_if':
      return { label: 'Điểm giả định', className: 'bg-amber-50 text-amber-800 border-amber-200' }
    case 'official':
      return { label: 'Điểm chính thức (xác thực)', className: 'bg-emerald-700 text-white border-emerald-800' }
    default:
      return { label: 'Chưa phân loại', className: 'bg-slate-100 text-slate-600 border-slate-200' }
  }
}

export const FEPN_CATEGORY_LABELS: Record<string, string> = {
  slides: 'Slide bài giảng',
  exercises: 'Bài tập & Thực hành',
  videos: 'Video bài giảng',
  exams: 'Đề thi & Đề cương',
  recordings: 'Ghi âm bài giảng',
}

export function isPortalAudioMaterial(m: {
  category?: string | null
  file_type?: string | null
  extra_info?: string | null
} | null | undefined): boolean {
  if (!m) return false
  const cat = String(m.category || '').toLowerCase()
  const ft = String(m.file_type || '').toLowerCase()
  const extra = String(m.extra_info || '')
  return cat === 'recordings' || cat === 'recording' || ft === 'audio' || extra.includes('[AUDIO_RECORDING]')
}

export function getFepnCategoryKey(m: {
  category?: string | null
  file_type?: string | null
  extra_info?: string | null
}): string {
  if (isPortalAudioMaterial(m)) return 'recordings'
  const cat = String(m.category || '').toLowerCase().trim()
  if (cat in FEPN_CATEGORY_LABELS) return cat
  return 'slides'
}

export function getFepnCategoryLabel(m: {
  category?: string | null
  file_type?: string | null
  extra_info?: string | null
}): string {
  return FEPN_CATEGORY_LABELS[getFepnCategoryKey(m)] || 'Tài liệu học tập'
}

/**
 * Converts Google Drive, Google Docs/Slides/Sheets, YouTube, or direct PDF URLs
 * into safe inline embed URLs so students can read/watch every FEPN/VNU material
 * natively inside VNU Portal.
 */
export function getPortalEmbedUrl(
  rawUrl: string | null | undefined,
  fileType?: string | null,
  pdfMode: 'native' | 'gdocs' = 'native'
): string {
  const url = sanitizePortalUrl(rawUrl)
  if (!url) return ''

  // 1. YouTube (watch, youtu.be, shorts, embed)
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    if (url.includes('/embed/')) return url
    let videoId = ''
    if (url.includes('v=')) {
      videoId = url.split('v=')[1]?.split('&')[0] || ''
    } else if (url.includes('youtu.be/')) {
      videoId = url.split('youtu.be/')[1]?.split('?')[0] || ''
    } else if (url.includes('/shorts/')) {
      videoId = url.split('/shorts/')[1]?.split('?')[0] || ''
    }
    if (videoId) return `https://www.youtube.com/embed/${videoId}?rel=0`
  }

  // 2. Google Drive (supports /file/d/ID, /open?id=ID, /uc?id=ID)
  if (url.includes('drive.google.com')) {
    const pathMatch = url.match(/\/d\/([a-zA-Z0-9_-]+)/)
    let fileId = pathMatch?.[1] || ''
    if (!fileId) {
      try {
        const parsed = new URL(url)
        fileId = parsed.searchParams.get('id') || ''
      } catch {}
    }
    if (fileId) {
      return `https://drive.google.com/file/d/${fileId}/preview`
    }
  }

  // 3. Google Docs / Slides / Sheets
  if (url.includes('docs.google.com')) {
    const docMatch = url.match(/docs\.google\.com\/(document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/)
    if (docMatch) {
      return `https://docs.google.com/${docMatch[1]}/d/${docMatch[2]}/preview`
    }
  }

  // 4. Direct PDF (handle query params like .pdf?token=...)
  let isPdf = String(fileType || '').toLowerCase() === 'pdf'
  if (!isPdf) {
    try {
      const parsed = new URL(url)
      isPdf = parsed.pathname.toLowerCase().endsWith('.pdf')
    } catch {
      isPdf = url.toLowerCase().endsWith('.pdf')
    }
  }
  if (isPdf) {
    if (pdfMode === 'gdocs') {
      return `https://docs.google.com/viewer?url=${encodeURIComponent(url)}&embedded=true`
    }
    return url.includes('#') ? url : `${url}#toolbar=1&navpanes=0`
  }

  return url
}
