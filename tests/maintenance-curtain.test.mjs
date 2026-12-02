import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

test('MaintenanceCurtain: targets 22:00 (10h00 tối) on 2026-12-02 UTC+7 and is mounted in RootLayout', () => {
  const curtainSrc = fs.readFileSync(
    path.join(process.cwd(), 'app/components/MaintenanceCurtain.tsx'),
    'utf8'
  )
  assert.ok(
    curtainSrc.includes('2026-12-02T22:00:00+07:00'),
    'MaintenanceCurtain phải đặt mốc mở lại là 2026-12-02T22:00:00+07:00'
  )
  assert.ok(
    curtainSrc.includes('if (!isMaintenanceActive || isAuthRoute) return null'),
    'MaintenanceCurtain phải tự động ẩn khi hết thời gian đếm ngược hoặc ở trang đăng nhập'
  )
  assert.ok(
    curtainSrc.includes("profileRole === 'admin'") && curtainSrc.includes('isPreviewing'),
    'MaintenanceCurtain phải cho phép tài khoản Admin xem trước trang'
  )

  const layoutSrc = fs.readFileSync(
    path.join(process.cwd(), 'app/layout.tsx'),
    'utf8'
  )
  assert.ok(
    layoutSrc.includes('MaintenanceCurtain'),
    'RootLayout phải gắn MaintenanceCurtain để phủ toàn hệ thống'
  )
})
