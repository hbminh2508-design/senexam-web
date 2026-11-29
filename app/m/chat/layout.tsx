import type { Metadata } from 'next'
import ChatMobileViewport from '@/components/chat/ChatMobileViewport'

export const metadata: Metadata = {
  title: 'Sen Chat Mobile | Nhắn Tin Mã Hóa E2EE',
  description: 'Trò chuyện mã hóa đầu cuối E2EE, nhóm bảo mật MLS và trợ lý học tập SenAI trên di động',
  manifest: '/sen-chat.webmanifest',
}

export default function MobileChatLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <ChatMobileViewport>{children}</ChatMobileViewport>
}
