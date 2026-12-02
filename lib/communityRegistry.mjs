/**
 * FEP&N Community Module Registry (Single Source of Truth)
 * Các module cộng đồng được định nghĩa và đăng ký tập trung trong mã nguồn.
 * Admin không thể tự tạo, sửa cấu trúc hoặc cấu hình module.
 */

export const COMMUNITY_MODULES = [
  {
    key: 'shirt-exchange',
    name: 'Trao đổi size áo',
    shortDesc: 'Đăng nguyện vọng đổi size áo đồng phục/áo khoa và tự động ghép cặp phù hợp với bạn.',
    route: '/cong-dong/trao-doi-size-ao',
    myRoute: '/cong-dong/trao-doi-size-ao/cua-toi',
    iconName: 'shirt',
    isEnabled: true,
    adminAdapterKey: 'shirt_exchange',
  },
]

export function getEnabledCommunityModules() {
  return COMMUNITY_MODULES.filter((m) => m.isEnabled)
}

export const COMMUNITY_ADMIN_EMAILS = ['25024009@vnu.edu.vn']

export function isCommunityAdminEmail(email) {
  if (!email || typeof email !== 'string') return false
  return COMMUNITY_ADMIN_EMAILS.includes(email.toLowerCase().trim())
}

export function getCommunityModuleByKey(key) {
  return COMMUNITY_MODULES.find((m) => m.key === key) || null
}
