'use client'

import { useEffect, useId, useRef } from 'react'
import type { ChangeEvent } from 'react'
import { FileText, Image, Mic, Plus } from 'lucide-react'

interface Props {
  open: boolean
  onToggle: () => void
  onClose: () => void
  onRecord: () => void
  onFiles: (files: File[]) => void
}

export default function ChatMobileAttachmentActions({ open, onToggle, onClose, onRecord, onFiles }: Props) {
  const panelId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const filePicker = useRef<HTMLInputElement>(null)
  const photoPicker = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    const handlePointer = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    window.addEventListener('pointerdown', handlePointer)
    return () => {
      window.removeEventListener('keydown', handleKey)
      window.removeEventListener('pointerdown', handlePointer)
    }
  }, [open, onClose])
  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const files = Array.from(input.files || [])
    input.value = ''
    if (files.length) onFiles(files)
  }

  const actions = [
    { label: 'Gửi thoại', icon: Mic, onClick: onRecord, color: 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200' },
    { label: 'Gửi tệp', icon: FileText, onClick: () => filePicker.current?.click(), color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200' },
    { label: 'Gửi ảnh', icon: Image, onClick: () => photoPicker.current?.click(), color: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200' },
  ]

  return <div ref={rootRef} className="shrink-0">
    <input ref={filePicker} type="file" multiple hidden onChange={pick} data-chat-picker="file" />
    <input ref={photoPicker} type="file" accept="image/*" multiple hidden onChange={pick} data-chat-picker="photo" />
    <button type="button" aria-expanded={open} aria-controls={open ? panelId : undefined}
      aria-label={open ? 'Đóng tùy chọn gửi' : 'Mở tùy chọn gửi'}
      onMouseDown={(event) => event.preventDefault()} onClick={onToggle}
      className="grid size-11 place-items-center rounded-full text-sky-700 transition-colors active:bg-sky-100 dark:text-sky-300 dark:active:bg-sky-950">
      <span className="grid size-8 place-items-center rounded-full bg-sky-100 dark:bg-sky-950">
        <Plus className={`size-5 motion-safe:transition-transform motion-safe:duration-200 ${open ? 'rotate-45' : ''}`} />
      </span>
    </button>
    {open && <div id={panelId} role="group" aria-label="Tùy chọn gửi"
      className="absolute inset-x-2.5 bottom-full z-20 mb-2 grid origin-bottom-left grid-cols-3 gap-1 rounded-2xl border border-slate-200 bg-white/95 p-2 shadow-xl backdrop-blur-md motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:slide-in-from-bottom-2 motion-safe:duration-200 dark:border-slate-700 dark:bg-slate-900/95">
      {actions.map(({ label, icon: Icon, onClick, color }) => (
        <button key={label} type="button" onMouseDown={(event) => event.preventDefault()}
          onClick={() => { onClick(); onClose() }}
          className="flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-95 dark:text-slate-200 dark:hover:bg-slate-800">
          <span className={`grid size-9 place-items-center rounded-xl ${color}`}><Icon className="size-[18px]" /></span>
          {label}
        </button>
      ))}
    </div>}
  </div>
}
