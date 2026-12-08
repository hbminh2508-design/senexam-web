'use client'

import React, { useMemo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { slugifyVi } from '@/lib/dhqghnUtils'

export interface TocHeading {
  id: string
  level: 2 | 3
  text: string
}

export function extractTocHeadings(markdown: string): TocHeading[] {
  if (!markdown) return []
  const lines = markdown.split('\n')
  const headings: TocHeading[] = []
  let inCodeFence = false

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (line.startsWith('```')) {
      inCodeFence = !inCodeFence
      continue
    }
    if (inCodeFence) continue
    const match = line.match(/^(#{2,3})\s+(.+)$/)
    if (match) {
      const level = match[1].length as 2 | 3
      const text = match[2].replace(/[*_`]/g, '').trim()
      const id = slugifyVi(text) || `muc-${headings.length + 1}`
      headings.push({ id, level, text })
    }
  }
  return headings
}

const FONT_SIZE_CLASSES = {
  sm: 'text-sm leading-6',
  base: 'text-[15px] leading-7',
  lg: 'text-base leading-8',
  xl: 'text-lg leading-9',
}

function extractReactText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(extractReactText).join('')
  if (React.isValidElement(node) && node.props && typeof node.props === 'object') {
    return extractReactText((node.props as any).children)
  }
  return ''
}

export default function TheoryMarkdownRenderer({
  content,
  fontScale = 'base',
  onOpenLegalCite,
  showSources = false,
  showExamples = true,
  showTrapNotes = true,
}: {
  content: string
  fontScale?: 'sm' | 'base' | 'lg' | 'xl'
  onOpenLegalCite?: (citeKey: string) => void
  showSources?: boolean
  showExamples?: boolean
  showTrapNotes?: boolean
}) {
  const safeContent = useMemo(() => String(content || ''), [content])

  return (
    <div
      className={`dhqghn-prose max-w-none text-slate-800 dark:text-slate-200 ${FONT_SIZE_CLASSES[fontScale]}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          h1: ({ children }) => (
            <h1 className="mt-6 mb-3 text-2xl font-bold text-slate-900 dark:text-white">
              {children}
            </h1>
          ),
          h2: ({ children }) => {
            const text = String(children ?? '')
            const id = slugifyVi(text)
            return (
              <h2
                id={id}
                className="scroll-mt-24 mt-8 mb-3 border-b border-slate-200 dark:border-slate-800 pb-2 text-xl font-bold text-slate-900 dark:text-white"
              >
                {children}
              </h2>
            )
          },
          h3: ({ children }) => {
            const text = String(children ?? '')
            const id = slugifyVi(text)
            return (
              <h3
                id={id}
                className="scroll-mt-24 mt-6 mb-2 text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                {children}
              </h3>
            )
          },
          p: ({ children }) => <p className="my-3">{children}</p>,
          ul: ({ children }) => <ul className="my-3 list-disc pl-6 space-y-1.5">{children}</ul>,
          ol: ({ children }) => <ol className="my-3 list-decimal pl-6 space-y-1.5">{children}</ol>,
          blockquote: ({ children }) => {
            const raw = extractReactText(children).trim()
            const isSource = /^(Nguồn tham khảo|Căn cứ \(|Phạm vi & Nguồn đối chiếu)/i.test(raw)
            const isExample = /^Ví dụ minh họa/i.test(raw)
            const isTrap = /^Lưu ý dễ nhầm/i.test(raw)

            if (isSource) {
              if (!showSources) {
                return (
                  <details className="my-1.5 inline-block mr-2">
                    <summary className="cursor-pointer list-none inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-blue-600">
                      <span>Nguồn đối chiếu</span>
                    </summary>
                    <div className="mt-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
                      {children}
                    </div>
                  </details>
                )
              }
              return (
                <blockquote className="my-3 border-l-4 border-slate-400 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 rounded-r-lg text-xs text-slate-600 dark:text-slate-300">
                  {children}
                </blockquote>
              )
            }

            if (isExample) {
              if (!showExamples) return null
              return (
                <blockquote className="my-3.5 border-l-4 border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 rounded-r-lg text-sm text-slate-700 dark:text-slate-200">
                  {children}
                </blockquote>
              )
            }

            if (isTrap) {
              if (!showTrapNotes) return null
              return (
                <blockquote className="my-3.5 border-l-4 border-rose-500 bg-rose-50/70 dark:bg-rose-950/30 px-4 py-3 rounded-r-lg text-sm text-rose-950 dark:text-rose-100">
                  {children}
                </blockquote>
              )
            }

            return (
              <blockquote className="my-4 border-l-4 border-blue-500 bg-blue-50/70 dark:bg-blue-950/30 px-4 py-3 rounded-r-lg text-slate-700 dark:text-slate-200">
                {children}
              </blockquote>
            )
          },
          table: ({ children }) => (
            <div className="my-4 w-full overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
              <table className="w-full border-collapse text-left text-sm">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="border-b border-slate-200 dark:border-slate-700 px-3 py-2.5 whitespace-nowrap">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-b border-slate-200 dark:border-slate-800 px-3 py-2 align-top">
              {children}
            </td>
          ),
          img: ({ src, alt }) => (
            <img
              src={typeof src === 'string' ? src : ''}
              alt={alt || 'Hình minh họa tài liệu'}
              loading="lazy"
              className="my-4 max-h-[480px] w-auto max-w-full rounded-lg border border-slate-200 dark:border-slate-700"
            />
          ),
          a: ({ href, children }) => {
            if (href && href.startsWith('#law:')) {
              const citeKey = href.slice(5)
              return (
                <button
                  type="button"
                  onClick={() => onOpenLegalCite?.(citeKey)}
                  className="inline-flex items-center gap-1 rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-xs font-medium text-sky-700 transition hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60"
                  title={`Xem căn cứ pháp luật: ${citeKey}`}
                >
                  {children}
                </button>
              )
            }
            const safeHref =
              href && (href.startsWith('/') || href.startsWith('https://') || href.startsWith('http://'))
                ? href
                : '#'
            return (
              <a
                href={safeHref}
                target={safeHref.startsWith('http') ? '_blank' : undefined}
                rel={safeHref.startsWith('http') ? 'noopener noreferrer' : undefined}
                className="font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                {children}
              </a>
            )
          },
          code: ({ className, children }) => {
            const isBlock = Boolean(className)
            if (isBlock) {
              return (
                <pre className="my-4 overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-100">
                  <code>{children}</code>
                </pre>
              )
            }
            return (
              <code className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[0.9em] font-mono text-blue-700 dark:text-blue-300">
                {children}
              </code>
            )
          },
        }}
      >
        {safeContent}
      </ReactMarkdown>
    </div>
  )
}
