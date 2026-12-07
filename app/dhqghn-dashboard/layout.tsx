import type { Metadata } from 'next'
import 'katex/dist/katex.min.css'
import DhqghnShell from '@/components/dhqghn/DhqghnShell'

export const metadata: Metadata = {
  title: 'Tài liệu ĐHQGHN — Powered by SenExam',
  description: 'Cổng tài liệu học tập, lý thuyết, câu hỏi ôn tập và danh mục đề kiểm tra dành cho sinh viên ĐHQGHN.',
}

export default function DhqghnDashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <DhqghnShell>{children}</DhqghnShell>
}
