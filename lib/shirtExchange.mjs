/**
 * FEP&N Shirt Size Exchange — Validation, Normalization & Smart Matching
 */

export const SHIRT_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL']

export function isValidShirtSize(size) {
  return typeof size === 'string' && SHIRT_SIZES.includes(size.trim().toUpperCase())
}

export function normalizeWhitespace(value) {
  if (typeof value !== 'string') return ''
  return value.trim().replace(/\s+/g, ' ')
}

/**
 * Chuẩn hóa & kiểm tra số điện thoại Việt Nam hợp lệ (hỗ trợ 0xxx và +84xxx).
 * Trả về số điện thoại chuẩn hóa (ví dụ 0912345678 hoặc +84912345678) hoặc null nếu không hợp lệ.
 */
export function normalizeAndValidateVnPhone(rawPhone) {
  if (typeof rawPhone !== 'string') return { valid: false, normalized: '', error: 'Thiếu số điện thoại liên hệ' }
  const compact = rawPhone.trim().replace(/[\s.\-()]/g, '')
  if (!compact) {
    return { valid: false, normalized: '', error: 'Vui lòng nhập số điện thoại liên hệ' }
  }

  // Hỗ trợ đầu 0 (10 số: 03, 05, 07, 08, 09) hoặc +84 (9 số sau +84)
  const vnRegex = /^(?:\+84|0)(?:3|5|7|8|9)\d{8}$/
  if (!vnRegex.test(compact)) {
    return {
      valid: false,
      normalized: compact,
      error: 'Số điện thoại Việt Nam không hợp lệ (hỗ trợ đầu 0 hoặc +84, gồm 10 chữ số).',
    }
  }

  const displayNormalized = compact.startsWith('+84') ? `0${compact.slice(3)}` : compact
  return { valid: true, normalized: displayNormalized, rawE164: `+84${displayNormalized.slice(1)}` }
}

export function validateShirtExchangeInput(input) {
  const fullName = normalizeWhitespace(input?.fullName || '')
  const className = normalizeWhitespace(input?.className || '')
  const note = normalizeWhitespace(input?.note || '')
  const currentSize = String(input?.currentSize || '').trim().toUpperCase()
  const desiredSize = String(input?.desiredSize || '').trim().toUpperCase()
  const phoneCheck = normalizeAndValidateVnPhone(input?.phoneNumber || '')
  const consentConfirmed = Boolean(input?.consentConfirmed)

  if (!fullName || fullName.length < 2) {
    return { valid: false, error: 'Vui lòng nhập họ và tên hợp lệ.' }
  }
  if (!className || className.length < 2) {
    return { valid: false, error: 'Vui lòng nhập tên lớp hợp lệ.' }
  }
  if (!phoneCheck.valid) {
    return { valid: false, error: phoneCheck.error }
  }
  if (!isValidShirtSize(currentSize)) {
    return { valid: false, error: 'Size áo đang có không hợp lệ.' }
  }
  if (!isValidShirtSize(desiredSize)) {
    return { valid: false, error: 'Size áo mong muốn không hợp lệ.' }
  }
  if (currentSize === desiredSize) {
    return { valid: false, error: 'Size áo đang có và size áo mong muốn không được giống nhau.' }
  }
  if (!consentConfirmed) {
    return { valid: false, error: 'Vui lòng xác nhận đồng ý chia sẻ thông tin liên hệ với thành viên đã đăng nhập.' }
  }
  if (note.length > 500) {
    return { valid: false, error: 'Ghi chú không được vượt quá 500 ký tự.' }
  }

  return {
    valid: true,
    data: {
      fullName,
      className,
      phoneNumber: phoneCheck.normalized,
      currentSize,
      desiredSize,
      note,
    },
  }
}

/**
 * Smart Matching:
 * A (currentSize, desiredSize) khớp hoàn toàn với B khi:
 * - A.currentSize === B.desiredSize
 * - A.desiredSize === B.currentSize
 * - Cả hai đều active & không bị ẩn (!isHidden)
 * - Thuộc hai tài khoản khác nhau (A.userId !== B.userId)
 */
export function isPerfectShirtMatch(a, b) {
  if (!a || !b) return false
  if (a.status !== 'active' || b.status !== 'active') return false
  if (a.is_hidden || a.isHidden || b.is_hidden || b.isHidden) return false
  const aUid = a.user_id || a.userId
  const bUid = b.user_id || b.userId
  if (!aUid || !bUid || aUid === bUid) return false

  const aCur = a.current_size || a.currentSize
  const aDes = a.desired_size || a.desiredSize
  const bCur = b.current_size || b.currentSize
  const bDes = b.desired_size || b.desiredSize

  return aCur === bDes && aDes === bCur
}

export function rankExchangesWithSmartMatch(exchanges, myActiveExchange) {
  if (!Array.isArray(exchanges)) return []
  const enriched = exchanges.map((item) => ({
    ...item,
    isMatch: myActiveExchange ? isPerfectShirtMatch(myActiveExchange, item) : false,
  }))

  return enriched.sort((a, b) => {
    if (a.isMatch !== b.isMatch) return a.isMatch ? -1 : 1
    return 0 // Giữ nguyên thứ tự sort (mới nhất/cũ nhất) trong cùng nhóm
  })
}

export function buildMatchDedupeKey(exchangeIdA, exchangeIdB) {
  const pair = [String(exchangeIdA), String(exchangeIdB)].sort()
  return `shirt_match:${pair[0]}:${pair[1]}`
}
