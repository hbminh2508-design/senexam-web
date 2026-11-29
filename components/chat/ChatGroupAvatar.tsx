'use client'

import type { SenChatConversation } from '@/lib/senChatStorage'

export default function ChatGroupAvatar({ conversation, name }: { conversation: SenChatConversation; name: string }) {
  const avatar = conversation.isGroup && (conversation.avatarUrl || conversation.partnerAvatar)
  return (
    <span className="relative grid h-full w-full place-items-center overflow-hidden rounded-[inherit]">
      {name.slice(0, 1).toUpperCase()}
      {avatar && <img key={avatar} src={avatar} alt="" className="absolute inset-0 h-full w-full object-cover"
        onError={(event) => { event.currentTarget.hidden = true }} />}
    </span>
  )
}
