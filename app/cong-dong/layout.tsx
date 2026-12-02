import React from 'react'
import FepnDisclaimerFooter from '@/components/FepnDisclaimerFooter'

export default function CongDongLayout({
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
