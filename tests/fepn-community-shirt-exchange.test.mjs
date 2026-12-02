import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {
  COMMUNITY_MODULES,
  getEnabledCommunityModules,
  getCommunityModuleByKey,
} from '../lib/communityRegistry.mjs'
import {
  SHIRT_SIZES,
  isValidShirtSize,
  normalizeAndValidateVnPhone,
  validateShirtExchangeInput,
  isPerfectShirtMatch,
  rankExchangesWithSmartMatch,
  buildMatchDedupeKey,
} from '../lib/shirtExchange.mjs'

test('FEP&N Community [1]: Registry chỉ kích hoạt module Trao đổi size áo, không có module giả', () => {
  const enabled = getEnabledCommunityModules()
  assert.equal(enabled.length, 1)
  assert.equal(enabled[0].key, 'shirt-exchange')
  assert.equal(enabled[0].route, '/cong-dong/trao-doi-size-ao')
  assert.ok(getCommunityModuleByKey('shirt-exchange'))
  assert.equal(getCommunityModuleByKey('fake-module'), null)
  assert.deepEqual(SHIRT_SIZES, ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'])
})

test('FEP&N Community [2]: Validation số điện thoại VN (0 / +84), size áo khác nhau, khoảng trắng & đồng ý chia sẻ', () => {
  assert.equal(isValidShirtSize('2XL'), true)
  assert.equal(isValidShirtSize('4XL'), false)

  const p1 = normalizeAndValidateVnPhone(' 0912 345 678 ')
  assert.equal(p1.valid, true)
  assert.equal(p1.normalized, '0912345678')

  const p2 = normalizeAndValidateVnPhone('+84987654321')
  assert.equal(p2.valid, true)
  assert.equal(p2.normalized, '0987654321')

  const pBad = normalizeAndValidateVnPhone('0123')
  assert.equal(pBad.valid, false)

  // Trùng size đang có và mong muốn -> từ chối
  const sameSize = validateShirtExchangeInput({
    fullName: '  Nguyễn   Văn A  ',
    className: ' QH-2025 ',
    phoneNumber: '0912345678',
    currentSize: 'L',
    desiredSize: 'L',
    consentConfirmed: true,
  })
  assert.equal(sameSize.valid, false)

  // Thiếu xác nhận đồng ý chia sẻ -> từ chối
  const noConsent = validateShirtExchangeInput({
    fullName: 'Nguyễn Văn A',
    className: 'QH-2025',
    phoneNumber: '0912345678',
    currentSize: 'S',
    desiredSize: 'L',
    consentConfirmed: false,
  })
  assert.equal(noConsent.valid, false)

  // Hợp lệ -> chuẩn hóa khoảng trắng
  const ok = validateShirtExchangeInput({
    fullName: '  Nguyễn   Văn A  ',
    className: '  K69-FEPN  ',
    phoneNumber: '+84912345678',
    currentSize: 's',
    desiredSize: 'l',
    note: '  Áo mới  ',
    consentConfirmed: true,
  })
  assert.equal(ok.valid, true)
  assert.equal(ok.data.fullName, 'Nguyễn Văn A')
  assert.equal(ok.data.className, 'K69-FEPN')
  assert.equal(ok.data.phoneNumber, '0912345678')
  assert.equal(ok.data.currentSize, 'S')
  assert.equal(ok.data.desiredSize, 'L')
  assert.equal(ok.data.note, 'Áo mới')
})

test('FEP&N Community [3]: Smart Matching S → L khớp L → S, ưu tiên đầu danh sách, bỏ qua bài ẩn/hoàn thành/cùng tài khoản', () => {
  const wishA = { id: 'a', user_id: 'u1', current_size: 'S', desired_size: 'L', status: 'active', is_hidden: false }
  const wishB = { id: 'b', user_id: 'u2', current_size: 'L', desired_size: 'S', status: 'active', is_hidden: false }
  const wishSameUser = { id: 'c', user_id: 'u1', current_size: 'L', desired_size: 'S', status: 'active', is_hidden: false }
  const wishHidden = { id: 'd', user_id: 'u3', current_size: 'L', desired_size: 'S', status: 'active', is_hidden: true }
  const wishCompleted = { id: 'e', user_id: 'u4', current_size: 'L', desired_size: 'S', status: 'completed', is_hidden: false }
  const wishOther = { id: 'f', user_id: 'u5', current_size: 'M', desired_size: 'XL', status: 'active', is_hidden: false }

  assert.equal(isPerfectShirtMatch(wishA, wishB), true)
  assert.equal(isPerfectShirtMatch(wishA, wishSameUser), false)
  assert.equal(isPerfectShirtMatch(wishA, wishHidden), false)
  assert.equal(isPerfectShirtMatch(wishA, wishCompleted), false)
  assert.equal(isPerfectShirtMatch(wishA, wishOther), false)

  const ranked = rankExchangesWithSmartMatch([wishOther, wishB], wishA)
  assert.equal(ranked[0].id, 'b')
  assert.equal(ranked[0].isMatch, true)
  assert.equal(ranked[1].isMatch, false)

  // Dedupe key đối xứng chống trùng thông báo
  assert.equal(buildMatchDedupeKey('id1', 'id2'), buildMatchDedupeKey('id2', 'id1'))
})

test('FEP&N Community [4]: Bảo mật API, RLS, tách bảng liên hệ, phân quyền Admin & routing tsv.fepn.senexam.me/cong-dong', () => {
  const listApi = fs.readFileSync(path.join(process.cwd(), 'app/api/cong-dong/trao-doi-size-ao/route.ts'), 'utf8')
  const getHandlerOnly = listApi.split('export async function POST')[0]
  assert.ok(!getHandlerOnly.includes('phone_number') && !getHandlerOnly.includes('community_exchange_contacts'), 'API GET danh sách công khai tuyệt đối không truy vấn hay trả về phone_number')

  const contactApi = fs.readFileSync(path.join(process.cwd(), 'app/api/cong-dong/trao-doi-size-ao/[id]/contact/route.ts'), 'utf8')
  assert.ok(contactApi.includes('getUserFromRequest'), 'API liên hệ bắt buộc đăng nhập')
  assert.ok(contactApi.includes('checkContactRateLimit'), 'API liên hệ phải có rate limit chống thu thập SĐT')
  assert.ok(contactApi.includes("exchange.status !== 'active' || exchange.is_hidden"), 'Phải chặn xem liên hệ bài đã ẩn/hoàn thành')

  const adminApi = fs.readFileSync(path.join(process.cwd(), 'app/api/cong-dong/admin/route.ts'), 'utf8')
  assert.ok(adminApi.includes('requireAdmin'), 'Admin API phải xác thực quyền ở backend')
  assert.ok(adminApi.includes("['hide', 'unhide']"), 'Admin chỉ được ẩn/hiện bài đăng')

  const sql = fs.readFileSync(path.join(process.cwd(), 'migrations/017_fepn_community_shirt_exchange.sql'), 'utf8')
  assert.ok(sql.includes('ENABLE ROW LEVEL SECURITY'), 'Phải bật RLS trên các bảng cộng đồng')
  assert.ok(sql.includes('uq_community_active_shirt_exchange'), 'Phải có partial unique index chống trùng nguyện vọng active')
  assert.ok(sql.includes('enforce_community_shirt_exchange_column_guards'), 'Phải có trigger bảo vệ cột theo vai trò')

  const mw = fs.readFileSync(path.join(process.cwd(), 'middleware.ts'), 'utf8')
  assert.ok(mw.includes("pathname.startsWith('/cong-dong')"), 'Middleware FEPN phải cho phép /cong-dong đi qua')
  assert.ok(mw.includes("'cong-dong'"), 'RESERVED_SLUGS phải chứa cong-dong')
  assert.ok(mw.includes("'/cong-dong'"), 'MOBILE_PASSTHROUGH_PREFIXES phải chứa /cong-dong')

  const bubble = fs.readFileSync(path.join(process.cwd(), 'app/components/SenChatFloatingBubble.tsx'), 'utf8')
  assert.ok(bubble.includes("pathname?.startsWith('/cong-dong')"), 'SenChatFloatingBubble phải ẩn trên /cong-dong và các trang FEPN')

  const fepnDash = fs.readFileSync(path.join(process.cwd(), 'app/fepn-dashboard/page.tsx'), 'utf8')
  assert.ok(fepnDash.includes('href="/cong-dong"'), 'fepn-dashboard phải có nút tới /cong-dong')

  const tsvDash = fs.readFileSync(path.join(process.cwd(), 'app/tsv-fepn/dashboard/page.tsx'), 'utf8')
  assert.ok(tsvDash.includes('href="/cong-dong"'), 'tsv-fepn/dashboard phải có nút tới /cong-dong')

  const mobileDash = fs.readFileSync(path.join(process.cwd(), 'app/m/page.tsx'), 'utf8')
  assert.ok(mobileDash.includes('href="/cong-dong"'), 'app/m/page.tsx phải có nút tới /cong-dong trên mobile')

  const shirtPage = fs.readFileSync(path.join(process.cwd(), 'app/cong-dong/trao-doi-size-ao/page.tsx'), 'utf8')
  assert.ok(shirtPage.includes('onAuthStateChange'), 'Trang trao đổi size áo phải đồng bộ lại phiên khi auth thay đổi')
  assert.ok(shirtPage.includes('getLoginUrl') && shirtPage.includes('refreshSession'), 'Trang trao đổi size áo phải kiểm tra/làm mới phiên và điều hướng đúng cổng đăng nhập theo subdomain')

  const fepnLogin = fs.readFileSync(path.join(process.cwd(), 'app/fepn-login/page.tsx'), 'utf8')
  assert.ok(fepnLogin.includes("params.get('returnUrl')"), 'fepn-login phải hỗ trợ quay lại returnUrl sau đăng nhập')

  const registry = fs.readFileSync(path.join(process.cwd(), 'lib/communityRegistry.mjs'), 'utf8')
  assert.ok(registry.includes('25024009@vnu.edu.vn'), 'Community registry phải cấp quyền admin cộng đồng cho 25024009@vnu.edu.vn')

  const supabaseAdminFile = fs.readFileSync(path.join(process.cwd(), 'lib/supabaseAdmin.ts'), 'utf8')
  assert.ok(!supabaseAdminFile.includes('25024009@vnu.edu.vn'), 'Tuyệt đối không cấp quyền global admin cho 25024009@vnu.edu.vn')

  const headerFile = fs.readFileSync(path.join(process.cwd(), 'components/cong-dong/CommunityHeader.tsx'), 'utf8')
  const shirtExchangePage = fs.readFileSync(path.join(process.cwd(), 'app/cong-dong/trao-doi-size-ao/page.tsx'), 'utf8')
  const overviewApi = fs.readFileSync(path.join(process.cwd(), 'app/api/cong-dong/overview/route.ts'), 'utf8')
  assert.ok(
    !headerFile.includes('FEP&N') &&
      !shirtExchangePage.includes('FEP&N') &&
      !overviewApi.includes('FEP&N') &&
      headerFile.includes('FEPN'),
    'Nhãn cộng đồng phải là FEPN, không dùng FEP&N'
  )

  const onePostSql = fs.readFileSync(path.join(process.cwd(), 'migrations/018_fepn_community_one_post_per_account.sql'), 'utf8')
  assert.ok(onePostSql.includes('enforce_single_shirt_exchange_per_user'), 'Migration 018 phải giới hạn 1 tài khoản chỉ đăng 1 lần')

  const allowRepostSql = fs.readFileSync(path.join(process.cwd(), 'migrations/019_fepn_community_allow_repost_after_cancel.sql'), 'utf8')
  assert.ok(allowRepostSql.includes("status IN ('active', 'completed')"), 'Migration 019 phải cho phép đăng lại sau khi đã hủy')

  assert.ok(headerFile.includes('/cong-dong-fepn-logo.png'), 'CommunityHeader phải sử dụng logo Cộng đồng FEPN mới')
})
