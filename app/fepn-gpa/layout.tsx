import type { Metadata } from 'next'
import FepnDisclaimerFooter from '@/components/FepnDisclaimerFooter'

export const metadata: Metadata = {
  title: 'Tài liệu FEPN - Tính Điểm GPA & CPA',
  description: 'Công cụ tính điểm học tập GPA và CPA tích lũy cho sinh viên FEPN UET',
  icons: {
    icon: '/fepn-logo.png',
    shortcut: '/fepn-logo.png',
    apple: '/fepn-logo.png',
  },
}

export default function FepnGpaLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex-1">{children}</div>
      <FepnDisclaimerFooter />
    </div>
  )
}
