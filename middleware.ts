import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// ========================================================
// 1. ANTI-DDOS & RATE LIMITING (Edge In-Memory Store)
// ========================================================
interface RateLimitRecord {
  count: number
  resetTime: number
}

const rateLimitStore = new Map<string, RateLimitRecord>()

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now()
  const record = rateLimitStore.get(key)

  // Dọn dẹp định kỳ để bảo vệ RAM máy chủ lưu trữ (chống tràn RAM ở quy mô lớn)
  if (rateLimitStore.size > 800) {
    rateLimitStore.forEach((val, k) => {
      if (now > val.resetTime) rateLimitStore.delete(k)
    })
    // Nếu vẫn vượt quá 800 mục sau khi xóa hết hạn, thu hồi 200 mục đầu tiên
    if (rateLimitStore.size > 800) {
      let evicted = 0
      for (const k of rateLimitStore.keys()) {
        rateLimitStore.delete(k)
        evicted++
        if (evicted >= 200) break
      }
    }
  }

  if (!record || now > record.resetTime) {
    rateLimitStore.set(key, { count: 1, resetTime: now + windowMs })
    return true
  }

  if (record.count >= maxRequests) {
    return false
  }

  record.count++
  return true
}

// Danh sách chữ ký các công cụ dò quét lỗ hổng & tấn công tự động
const MALICIOUS_PATTERNS = [
  'sqlmap',
  'nikto',
  'masscan',
  'wpscan',
  'dirbuster',
  'nmap',
  'acunetix',
  'havij',
  'zgrab',
  'shodan',
  'censys',
  'nuclei',
  'gobuster',
  'ffuf',
]

// Hàm gán các Security Headers chuẩn OWASP cho mọi response
function applySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set('X-Frame-Options', 'SAMEORIGIN')
  res.headers.set('X-Content-Type-Options', 'nosniff')
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.headers.set('X-XSS-Protection', '1; mode=block')
  res.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload')
  res.headers.set('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()')
  res.headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups')
  res.headers.set('X-Permitted-Cross-Domain-Policies', 'none')
  return res
}

// Hàm gán Security Headers siêu bảo mật nghiêm ngặt cho Sen Chat E2EE
function applyChatSecurityHeaders(res: NextResponse): NextResponse {
  applySecurityHeaders(res)
  res.headers.set('X-Frame-Options', 'DENY')
  res.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.googleusercontent.com https://drive.google.com https://*.supabase.co https://*.senexam.me; connect-src 'self' blob: https://*.supabase.co wss://*.supabase.co https://*.senexam.me wss://*.senexam.me https://*.livekit.cloud wss://*.livekit.cloud https://www.googleapis.com https://oauth2.googleapis.com; media-src 'self' blob: data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self';"
  )
  res.headers.set('Permissions-Policy', 'camera=(self), microphone=(self), display-capture=(self), geolocation=()')
  return res
}

export function middleware(request: NextRequest) {
  const hostname = request.headers.get('host') || ''
  const url = request.nextUrl.clone()
  const pathname = url.pathname
  const userAgent = request.headers.get('user-agent')?.toLowerCase() || ''
  const clientIp =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'anonymous'

  // Bỏ qua các file tĩnh
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/auth') ||
    pathname.includes('.')
  ) {
    return NextResponse.next()
  }

  // 1. Chặn các công cụ rà quét & bot tấn công độc hại
  const isMaliciousBot = MALICIOUS_PATTERNS.some((pattern) => userAgent.includes(pattern))
  if (isMaliciousBot) {
    return new NextResponse('Access Denied: Malicious activity detected.', { status: 403 })
  }

  // 1.5 Chặn quét các tệp nhạy cảm (Scanner & Exploit Probing)
  const pathLower = pathname.toLowerCase()
  if (
    pathLower.endsWith('.env') ||
    pathLower.endsWith('.git') ||
    pathLower.endsWith('.bak') ||
    pathLower.endsWith('.sql') ||
    pathLower.includes('wp-admin') ||
    pathLower.includes('phpmyadmin') ||
    pathLower.includes('cgi-bin') ||
    pathLower.includes('actuator') ||
    pathLower.includes('/etc/passwd')
  ) {
    return new NextResponse('Access Denied: Security probe detected.', { status: 403 })
  }

  // 2. Chặn các query parameter chứa payload tấn công XSS / SQLi / Path Traversal rõ ràng
  const searchLower = url.search.toLowerCase()
  if (
    searchLower.includes('<script') ||
    searchLower.includes('javascript:') ||
    searchLower.includes('union%20select') ||
    searchLower.includes('exec(') ||
    searchLower.includes('base64_decode') ||
    searchLower.includes('../') ||
    searchLower.includes('..%2f') ||
    searchLower.includes('etc/passwd') ||
    searchLower.includes('${') ||
    searchLower.includes('eval(')
  ) {
    return new NextResponse('Bad Request: Invalid parameters detected.', { status: 400 })
  }

  // 3. Anti-DDoS & Rate Limiting
  const isSensitivePath =
    pathname === '/fepn-login' ||
    pathname === '/login' ||
    pathname === '/fepn-admin' ||
    pathname === '/admin' ||
    pathname.startsWith('/api/admin') ||
    pathname.startsWith('/api/fepn-auth') ||
    pathname.startsWith('/api/gift-codes') ||
    pathname.startsWith('/api/beta') ||
    pathname.startsWith('/api/gemini') ||
    pathname.startsWith('/api/chat/attachments/upload') ||
    pathname.startsWith('/api/chat/stt') ||
    pathname.startsWith('/api/chat/device-management') ||
    pathname.startsWith('/api/chat/friend-invitation') ||
    pathname.startsWith('/api/chat/account/purge') ||
    pathname.startsWith('/api/chat/mls/key-package')

  // Đường dẫn nhạy cảm: tối đa 35 req/phút; Đường dẫn thông thường: tối đa 140 req/10s
  const limitKey = isSensitivePath ? `auth_${clientIp}` : `gen_${clientIp}`
  const maxReqs = isSensitivePath ? 35 : 140
  const windowMs = isSensitivePath ? 60 * 1000 : 10 * 1000

  const isAllowed = checkRateLimit(limitKey, maxReqs, windowMs)
  if (!isAllowed) {
    const errorResponse = new NextResponse(
      JSON.stringify({
        error: 'Too Many Requests',
        message: 'Hệ thống phát hiện tần suất yêu cầu bất thường từ thiết bị của bạn. Vui lòng chờ giây lát để tiếp tục.',
        status: 429,
      }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': '30',
        },
      }
    )
    return applySecurityHeaders(errorResponse)
  }

  // Chống rà quét & Email Enumeration cho Sen Chat: Tối đa 5 lượt tìm kiếm/phút
  if (pathname.startsWith('/api/chat/friend-lookup')) {
    const isFriendLookupAllowed = checkRateLimit(`email_lookup_${clientIp}`, 5, 60 * 1000)
    if (!isFriendLookupAllowed) {
      return applyChatSecurityHeaders(
        new NextResponse(
          JSON.stringify({
            error: 'Too Many Requests',
            message: 'Bạn đã thực hiện quá nhiều yêu cầu tìm kiếm. Vui lòng chờ 1 phút để tiếp tục.',
            status: 429,
          }),
          {
            status: 429,
            headers: {
              'Content-Type': 'application/json',
              'Retry-After': '60',
            },
          }
        )
      )
    }
  }

  // Bỏ qua các API route sau khi đã qua lớp kiểm tra rate limit & bot
  if (pathname.startsWith('/api')) {
    if (pathname.startsWith('/api/chat')) {
      return applyChatSecurityHeaders(NextResponse.next())
    }
    return applySecurityHeaders(NextResponse.next())
  }

  // 4.5 Kiểm tra nếu truy cập qua các subdomain
  const isMobileSubdomain =
    hostname.startsWith('m.senexam.') ||
    hostname.startsWith('m.') ||
    hostname.startsWith('mobile.') ||
    hostname.includes('m.localhost')

  const isSebSubdomain =
    hostname.startsWith('seb.thicu.tailieufepn.') ||
    hostname.startsWith('seb.') ||
    hostname.startsWith('thicu.')

  const isSenGraphSubdomain =
    hostname.startsWith('sengraph.senexam.') ||
    hostname.startsWith('sengraph.') ||
    hostname.startsWith('graph.')

  const isFepnSubdomain =
    hostname.startsWith('tsv.fepn.') ||
    hostname.startsWith('fepn.')

  const isBreatheUSubdomain =
    hostname.startsWith('breathu.') ||
    hostname.startsWith('breatheu.') ||
    hostname.includes('breathu.senexam.') ||
    hostname.includes('breatheu.senexam.')

  const isNopQuyLopSubdomain =
    hostname.startsWith('nopquylop.') ||
    hostname.includes('nopquylop.senexam.')

  const isChatSubdomain =
    hostname.startsWith('chat.senexam.') ||
    hostname.startsWith('chat.') ||
    hostname.includes('chat.localhost')

  const isConversationLink = /^\/(?:chat|m\/chat)\/e2ee\/[0-9a-f]{64}\/?$/.test(pathname) ||
    (isChatSubdomain && /^\/e2ee\/[0-9a-f]{64}\/?$/.test(pathname))
  if (isConversationLink) {
    const mobile = /android|iphone|ipad|ipod|mobile/i.test(userAgent) && !url.searchParams.has('desktop')
    url.pathname = isMobileSubdomain || mobile ? '/m/chat' : '/chat'
    const response = applyChatSecurityHeaders(NextResponse.rewrite(url))
    response.headers.set('X-Robots-Tag', 'noindex, nofollow')
    response.headers.set('Cache-Control', 'private, no-store')
    return response
  }

  // 4.5.1 DỰ ÁN LỚN: M.SENEXAM.ME - GIAO DIỆN THUẦN MOBILE 100%
  if (isMobileSubdomain) {
    // Miễn trừ hoàn toàn hệ thống Bầu cử FEPN (không bắt đăng nhập, không rewrite)
    if (pathname.startsWith('/baucu') || pathname.startsWith('/api/baucu')) {
      return applySecurityHeaders(NextResponse.next())
    }
    if (pathname === '/' || pathname === '/dashboard') {
      url.pathname = '/m'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname.startsWith('/exams/') || pathname.startsWith('/new-exams/')) {
      const examId = pathname.replace(/^\/(?:new-)?exams\//, '')
      url.pathname = `/m/exams/${examId}`
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/exams' || pathname === '/new-exams') {
      url.pathname = '/m/sen-ground'
      url.searchParams.set('tab', 'exams')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/library' || pathname === '/new-library') {
      url.pathname = '/m/sen-ground'
      url.searchParams.set('tab', 'library')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (
      pathname === '/history' ||
      pathname === '/new-history' ||
      pathname === '/submissions' ||
      pathname === '/new-submissions' ||
      pathname === '/new-history-submissions'
    ) {
      url.pathname = '/m/sen-ground'
      url.searchParams.set('tab', 'history')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/sen-ground' || pathname === '/new-sen-ground') {
      url.pathname = '/m/sen-ground'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/setup-courses' || pathname === '/create' || pathname === '/new-setup-course' || pathname === '/new-setup-courses') {
      url.pathname = '/m/sen-ground'
      url.searchParams.set('tab', 'exams')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/login' || pathname === '/idp' || pathname === '/new-sign') {
      url.pathname = '/new-idp'
      url.searchParams.set('returnUrl', '/m')
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/new-idp') {
      return applySecurityHeaders(NextResponse.next())
    }
    if (pathname === '/pay' || pathname === '/new-pay' || pathname === '/vip' || pathname === '/new-vip' || pathname === '/new-exclusive-store' || pathname === '/exclusive-store' || pathname === '/new-codes' || pathname === '/codes') {
      url.pathname = '/m/pay'
      if (pathname === '/new-exclusive-store' || pathname === '/exclusive-store') url.searchParams.set('tab', 'exclusive')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname.startsWith('/new-submissions/') || pathname.startsWith('/submissions/')) {
      const subId = pathname.replace(/^\/(?:new-)?submissions\//, '')
      url.pathname = `/m/submissions/${subId}`
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/profile' || pathname === '/new-profile') {
      url.pathname = '/m/profile'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    // Hỗ trợ Sen Chat E2EE trên Mobile Subdomain (m.senexam.me/chat)
    if (pathname === '/chat' || pathname.startsWith('/chat')) {
      url.pathname = '/m/chat'
      return applyChatSecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/m/chat' || pathname.startsWith('/m/chat/')) {
      return applyChatSecurityHeaders(NextResponse.next())
    }
    if (pathname.startsWith('/m')) {
      return applySecurityHeaders(NextResponse.next())
    }
    // Cho phép tất cả các ứng dụng học tập/tiện ích trên m.senexam.me mở đúng trang, không bị đẩy ngược về /m
    const MOBILE_PASSTHROUGH_PREFIXES = [
      '/new-video',
      '/new-focus',
      '/new-labs',
      '/new-mark-calculate',
      '/new-senai-studio',
      '/new-senai',
      '/read',
      '/new-schedule',
      '/new-student',
      '/new-media',
      '/new-beta',
      '/new-teacher',
      '/new-admin-dashboard',
      '/new-announcement',
      '/new-change-password',
      '/new-reset-password',
      '/sengraph',
      '/nopquylop',
      '/cong-dong',
      '/dhqghn-dashboard',
      '/university-exams',
      '/privacy',
      '/terms',
    ]
    if (MOBILE_PASSTHROUGH_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
      return applySecurityHeaders(NextResponse.next())
    }
    // Mặc định fallback về trang chủ mobile /m
    url.pathname = '/m'
    return applySecurityHeaders(NextResponse.rewrite(url))
  }

  // 4.6 Chuyển hướng các đường dẫn cũ sang giao diện Mới (New UI) trên miền chính
  if (!isSebSubdomain && !isFepnSubdomain && !isSenGraphSubdomain && !isBreatheUSubdomain && !isNopQuyLopSubdomain && !isChatSubdomain) {
    // Tự động chuyển qua m.senexam.me khi phát hiện thiết bị di động truy cập miền chính
    const isMobileDevice = /android|iphone|ipad|ipod|mobile/i.test(userAgent)
    if (isMobileDevice && !url.searchParams.has('desktop') && !pathname.startsWith('/api') && !pathname.startsWith('/auth') && !pathname.startsWith('/_next') && !pathname.startsWith('/baucu')) {
      if (!hostname.includes('localhost') && !hostname.includes('127.0.0.1') && !isMobileSubdomain) {
        let targetPath = pathname
        if (pathname === '/new-sen-ground' || pathname === '/sen-ground') targetPath = '/sen-ground'
        else if (pathname === '/new-exams' || pathname === '/exams') targetPath = '/exams'
        else if (pathname.startsWith('/new-exams/') || pathname.startsWith('/exams/')) targetPath = pathname.replace(/^\/new-exams/, '/exams')
        else if (pathname === '/new-library' || pathname === '/library') targetPath = '/library'
        else if (pathname === '/new-history' || pathname === '/history' || pathname === '/new-submissions' || pathname === '/submissions' || pathname === '/new-history-submissions') targetPath = '/history'
        else if (pathname === '/new-pay' || pathname === '/pay' || pathname === '/vip' || pathname === '/new-vip' || pathname === '/exclusive-store' || pathname === '/codes') targetPath = '/pay'
        else if (pathname === '/new-profile' || pathname === '/profile') targetPath = '/profile'
        else if (pathname === '/chat' || pathname.startsWith('/chat/') || pathname === '/m/chat' || pathname.startsWith('/m/chat/')) targetPath = '/chat'
        else if (pathname === '/dashboard' || pathname === '/new-dashboard') targetPath = '/'

        const targetUrl = new URL(targetPath + request.nextUrl.search, 'https://m.senexam.me')
        return applyChatSecurityHeaders(NextResponse.redirect(targetUrl, 307))
      }

      if (pathname.startsWith('/new-exams/') || pathname.startsWith('/exams/')) {
        const id = pathname.replace(/^\/(?:new-)?exams\//, '')
        url.pathname = `/m/exams/${id}`
        return applySecurityHeaders(NextResponse.rewrite(url))
      }
      if (pathname === '/exams' || pathname === '/new-exams') {
        url.pathname = '/m/sen-ground'
        url.searchParams.set('tab', 'exams')
        return applySecurityHeaders(NextResponse.rewrite(url))
      }
      if (pathname === '/library' || pathname === '/new-library') {
        url.pathname = '/m/sen-ground'
        url.searchParams.set('tab', 'library')
        return applySecurityHeaders(NextResponse.rewrite(url))
      }
      if (
        pathname === '/history' ||
        pathname === '/new-history' ||
        pathname === '/submissions' ||
        pathname === '/new-submissions' ||
        pathname === '/new-history-submissions'
      ) {
        url.pathname = '/m/sen-ground'
        url.searchParams.set('tab', 'history')
        return applySecurityHeaders(NextResponse.rewrite(url))
      }
      if (pathname === '/new-sen-ground' || pathname === '/sen-ground') {
        url.pathname = '/m/sen-ground'
        return applySecurityHeaders(NextResponse.rewrite(url))
      }
      if (
        pathname === '/new-pay' ||
        pathname === '/pay' ||
        pathname === '/vip' ||
        pathname === '/new-vip' ||
        pathname === '/exclusive-store' ||
        pathname === '/new-exclusive-store' ||
        pathname === '/codes' ||
        pathname === '/new-codes'
      ) {
        url.pathname = `/m/pay`
        return applySecurityHeaders(NextResponse.rewrite(url))
      }
      if (pathname === '/new-profile' || pathname === '/profile') {
        url.pathname = `/m/profile`
        return applySecurityHeaders(NextResponse.rewrite(url))
      }
      if (pathname === '/new-idp' || pathname === '/idp' || pathname === '/login' || pathname === '/new-sign') {
        url.pathname = `/new-idp`
        url.searchParams.set('returnUrl', '/m')
        return applySecurityHeaders(NextResponse.redirect(url))
      }
      if (pathname === '/' || pathname === '/dashboard' || pathname === '/new-dashboard') {
        url.pathname = '/m'
        return applySecurityHeaders(NextResponse.rewrite(url))
      }
      if (pathname.startsWith('/m')) {
        return applySecurityHeaders(NextResponse.next())
      }
    }
    if (pathname === '/admin') {
      url.pathname = '/new-admin'
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/announcements') {
      url.pathname = '/new-announcement'
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/exams' || pathname.startsWith('/exams/')) {
      url.pathname = pathname.replace('/exams', '/new-exams')
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/exclusive-store' || pathname === '/new-exclusive-store') {
      url.pathname = '/new-pay'
      url.searchParams.set('tab', 'exclusive')
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/codes' || pathname === '/new-codes') {
      url.pathname = '/new-pay'
      url.searchParams.set('tab', 'giftcode')
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/focus') {
      url.pathname = '/new-focus'
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/library') {
      url.pathname = '/new-library'
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/senai-studio') {
      url.pathname = '/new-senai-studio'
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (
      pathname === '/submissions' ||
      pathname.startsWith('/submissions/') ||
      pathname === '/history' ||
      pathname.startsWith('/history/') ||
      pathname === '/new-submissions' ||
      pathname.startsWith('/new-submissions/') ||
      pathname === '/new-history' ||
      pathname.startsWith('/new-history/')
    ) {
      const match = pathname.match(/^\/(?:new-)?(?:submissions|history)(?:\/(.+))?$/)
      const subId = match?.[1]
      url.pathname = subId ? `/new-history-submissions/${subId}` : '/new-history-submissions'
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/vip' || pathname === '/new-vip') {
      url.pathname = '/new-pay'
      url.searchParams.set('tab', 'vip')
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/vi-sen' || pathname === '/new-sencash') {
      url.pathname = '/new-pay'
      url.searchParams.set('tab', 'wallet')
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/senai' || pathname === '/new-senai') {
      url.pathname = '/new-pay'
      url.searchParams.set('tab', 'quota')
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/tinhdiem') {
      url.pathname = '/new-mark-calculate'
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/phongthinghiem') {
      url.pathname = '/new-labs'
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/senvideo') {
      url.pathname = '/new-video'
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/sen-cap-lai-mat-khau') {
      url.pathname = '/new-reset-password'
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/forum' || pathname.startsWith('/forum/') || pathname === '/mes') {
      url.pathname = '/new-media'
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/idp') {
      url.pathname = '/new-idp'
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/new-sign') {
      url.pathname = '/new-idp'
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/setup-course' || pathname === '/setup-courses' || pathname === '/new-setup-course') {
      url.pathname = '/new-setup-courses'
      return applySecurityHeaders(NextResponse.redirect(url))
    }
    if (pathname === '/new-ui-testing') {
      url.pathname = '/new-dashboard'
      return applySecurityHeaders(NextResponse.redirect(url))
    }
  }

  // 4.7 Đường dẫn dạng /fepn- (áp dụng trên mọi domain/subdomain)
  if (pathname.startsWith('/fepn-')) {
    // fepn-login, fepn-dashboard, fepn-recap, fepn-admin, fepn-gpa, fepn-gift, fepn-schedule, fepn-reset-password là các trang độc lập có sẵn thư mục
    if (
      pathname === '/fepn-login' ||
      pathname === '/fepn-dashboard' ||
      pathname === '/fepn-recap' ||
      pathname === '/fepn-admin' ||
      pathname === '/fepn-gpa' ||
      pathname === '/fepn-gift' ||
      pathname === '/fepn-schedule' ||
      pathname === '/fepn-reset-password'
    ) {
      return applySecurityHeaders(NextResponse.next())
    }
    // fepn-[mã môn học]: rewrite ngầm sang /tsv-fepn/[slug] để giữ nguyên URL fepn-[mã môn học] trên thanh địa chỉ
    url.pathname = `/tsv-fepn/${pathname.slice(1)}`
    return applySecurityHeaders(NextResponse.rewrite(url))
  }

  if (isSebSubdomain) {
    if (pathname === '/' || pathname === '/dashboard') {
      url.pathname = '/seb-dashboard'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/login') {
      url.pathname = '/seb-login'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/profile') {
      url.pathname = '/seb-profile'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/admin') {
      url.pathname = '/seb-admin'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname.startsWith('/exam/')) {
      url.pathname = `/seb-exam/${pathname.replace('/exam/', '')}`
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname.startsWith('/exams/')) {
      url.pathname = `/seb-exam/${pathname.replace('/exams/', '')}`
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname.startsWith('/seb-')) {
      return applySecurityHeaders(NextResponse.next())
    }
  }

  if (isSenGraphSubdomain) {
    if (pathname === '/' || pathname === '/dashboard') {
      url.pathname = '/sengraph'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname.startsWith('/sengraph')) {
      return applySecurityHeaders(NextResponse.next())
    }
  }

  // 4.9 Kiểm tra nếu truy cập qua subdomain breathu.senexam.me hoặc breatheu.senexam.me
  if (isBreatheUSubdomain) {
    if (pathname === '/' || pathname === '/dashboard') {
      url.pathname = '/breathe-u'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/login') {
      url.pathname = '/breathe-u'
      url.searchParams.set('screen', '2_login')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/register' || pathname === '/signup') {
      url.pathname = '/breathe-u'
      url.searchParams.set('screen', '3_register')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/home') {
      url.pathname = '/breathe-u'
      url.searchParams.set('screen', '4_home')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/knowledge' || pathname === '/articles') {
      url.pathname = '/breathe-u'
      url.searchParams.set('screen', '5_knowledge')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/article') {
      url.pathname = '/breathe-u'
      url.searchParams.set('screen', '6_article')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/challenge' || pathname === '/challenges') {
      url.pathname = '/breathe-u'
      url.searchParams.set('screen', '7_challenge')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/commitment' || pathname === '/cam-ket') {
      url.pathname = '/breathe-u'
      url.searchParams.set('screen', '8_commitment')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/report' || pathname === '/phan-anh') {
      url.pathname = '/breathe-u'
      url.searchParams.set('screen', '9_report')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/community' || pathname === '/cong-dong') {
      url.pathname = '/breathe-u'
      url.searchParams.set('screen', '10_community')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/map' || pathname === '/ban-do') {
      url.pathname = '/breathe-u'
      url.searchParams.set('screen', '11_map')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/profile' || pathname === '/me' || pathname === '/ca-nhan') {
      url.pathname = '/breathe-u'
      url.searchParams.set('screen', '12_profile')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/achievements' || pathname === '/rank' || pathname === '/thanh-tich') {
      url.pathname = '/breathe-u'
      url.searchParams.set('screen', '13_achievement')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname === '/settings' || pathname === '/cai-dat') {
      url.pathname = '/breathe-u'
      url.searchParams.set('screen', '14_settings')
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname.startsWith('/breathe-u')) {
      return applySecurityHeaders(NextResponse.next())
    }
    // Mặc định mọi path khác trên subdomain breathu.senexam.me đều rewrite về /breathe-u
    url.pathname = '/breathe-u'
    return applySecurityHeaders(NextResponse.rewrite(url))
  }

  // 4.10 Kiểm tra nếu truy cập qua subdomain nopquylop.senexam.me
  if (isNopQuyLopSubdomain) {
    if (pathname === '/' || pathname === '/dashboard') {
      url.pathname = '/nopquylop'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname.startsWith('/nopquylop')) {
      return applySecurityHeaders(NextResponse.next())
    }
    url.pathname = `/nopquylop${pathname}`
    return applySecurityHeaders(NextResponse.rewrite(url))
  }

  // 4.11 Định tuyến Subdomain Sen Chat: chat.senexam.me
  if (isChatSubdomain) {
    const isMobileDevice = /android|iphone|ipad|ipod|mobile/i.test(userAgent)
    if (
      isMobileDevice &&
      pathname !== '/new-idp' &&
      !url.searchParams.has('desktop') &&
      !hostname.includes('localhost') &&
      !hostname.includes('127.0.0.1')
    ) {
      const mobileChatUrl = new URL('/chat' + request.nextUrl.search, 'https://m.senexam.me')
      return applyChatSecurityHeaders(NextResponse.redirect(mobileChatUrl, 307))
    }
    if (pathname === '/' || pathname === '/dashboard') {
      url.pathname = isMobileDevice ? '/m/chat' : '/chat'
      return applyChatSecurityHeaders(NextResponse.rewrite(url))
    }
    if (pathname.startsWith('/chat') || pathname.startsWith('/m/chat')) {
      return applyChatSecurityHeaders(NextResponse.next())
    }
    if (pathname === '/login' || pathname === '/idp') {
      url.pathname = '/new-idp'
      url.searchParams.set('returnUrl', '/chat')
      return applyChatSecurityHeaders(NextResponse.redirect(url))
    }
  }

  // Áp dụng Security Headers siêu bảo mật cho đường dẫn /chat
  if (pathname.startsWith('/chat') || pathname.startsWith('/m/chat')) {
    return applyChatSecurityHeaders(NextResponse.next())
  }

  // 5. Kiểm tra nếu truy cập qua subdomain tsv.fepn.senexam.me hoặc fepn.senexam.me
  if (isFepnSubdomain) {
    // 5.1 Trang chủ subdomain -> Chuyển vào FEPN Dashboard
    if (pathname === '/' || pathname === '/dashboard') {
      url.pathname = '/fepn-dashboard'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }

    // 5.2 Trang login -> Chuyển vào FEPN Login
    if (pathname === '/login') {
      url.pathname = '/fepn-login'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }

    // 5.3 Trang Recap
    if (pathname === '/recap' || pathname === '/fepn-recap') {
      url.pathname = '/fepn-recap'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }

    // 5.4 Trang GPA Calculator
    if (pathname === '/gpa' || pathname === '/fepn-gpa') {
      url.pathname = '/fepn-gpa'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }

    // 5.5 Trang Gift
    if (pathname === '/gift' || pathname === '/fepn-gift') {
      url.pathname = '/fepn-gift'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }

    // 5.6 Trang Schedule (Thời Khóa Biểu)
    if (pathname === '/schedule' || pathname === '/fepn-schedule') {
      url.pathname = '/fepn-schedule'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }

    // 5.7 Trang Admin Subdomain -> Chuyển vào FEPN Admin
    if (pathname === '/admin' || pathname === '/fepn-admin') {
      url.pathname = '/fepn-admin'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }

    // 5.8 Trang Cấp Lại Mật Khẩu FEPN
    if (
      pathname === '/reset-password' ||
      pathname === '/fepn-reset-password' ||
      pathname === '/sen-cap-lai-mat-khau' ||
      pathname === '/cap-lai-mat-khau'
    ) {
      url.pathname = '/fepn-reset-password'
      return applySecurityHeaders(NextResponse.rewrite(url))
    }

    // 5.9 Các đường dẫn hệ thống đã có (bao gồm các trang SEB / Sen Exam Canvas, không rewrite sang môn học)
    if (
      pathname.startsWith('/tsv-fepn') ||
      pathname.startsWith('/new-sign') ||
      pathname.startsWith('/fepn-reset-password') ||
      pathname.startsWith('/new-reset-password') ||
      pathname.startsWith('/legacy-') ||
      pathname.startsWith('/seb-') ||
      pathname.startsWith('/seb') ||
      pathname.startsWith('/new-') ||
      pathname.startsWith('/sengraph') ||
      pathname.startsWith('/chat') ||
      pathname.startsWith('/cong-dong')
    ) {
      return applySecurityHeaders(NextResponse.next())
    }

    // 5.10 Nếu là đường dẫn môn học dạng tsv.fepn.senexam.me/[mã môn]
    const slug = pathname.slice(1) // Bỏ dấu /
    const RESERVED_SLUGS = [
      'dashboard',
      'login',
      'recap',
      'gpa',
      'gift',
      'schedule',
      'admin',
      'api',
      'auth',
      'sengraph',
      'chat',
      'cong-dong',
      'reset-password',
      'fepn-reset-password',
      'seb-dashboard',
      'seb-login',
      'seb-profile',
      'seb-admin',
      'seb-exam',
      'seb-reviews',
    ]
    if (
      RESERVED_SLUGS.includes(slug.toLowerCase()) ||
      slug.toLowerCase().startsWith('seb-') ||
      slug.toLowerCase().startsWith('seb')
    ) {
      if (slug === 'reset-password' || slug === 'fepn-reset-password') {
        url.pathname = '/fepn-reset-password'
        return applySecurityHeaders(NextResponse.rewrite(url))
      }
      return applySecurityHeaders(NextResponse.next())
    }

    if (slug) {
      url.pathname = `/tsv-fepn/${slug}`
      return applySecurityHeaders(NextResponse.rewrite(url))
    }
  }

  // Tự động chuyển hướng /login sang /new-idp trên domain chính
  if (!isBreatheUSubdomain && pathname === '/login') {
    url.pathname = '/new-idp'
    return applySecurityHeaders(NextResponse.redirect(url))
  }

  return applySecurityHeaders(NextResponse.next())
}

export const config = {
  matcher: [
    /*
     * Bỏ qua các tài nguyên tĩnh: _next/static, _next/image, favicon, v.v.
     */
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\..*).*)',
    '/',
  ],
}
