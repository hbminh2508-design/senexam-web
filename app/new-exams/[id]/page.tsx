'use client'

import React from 'react'
import { useParams } from 'next/navigation'
import NewExamRoom from '@/app/components/NewExamRoom'

export default function NewExamRoomPage() {
  const params = useParams()
  const examId = (params?.id as string) || ''

  return <NewExamRoom examId={examId} mode="standard" />
}
