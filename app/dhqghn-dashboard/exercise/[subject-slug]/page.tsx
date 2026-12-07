'use client'

import React from 'react'
import { useParams } from 'next/navigation'
import ExercisePracticeRunner from '@/components/dhqghn/ExercisePracticeRunner'

export default function DhqghnSubjectExercisePage() {
  const params = useParams()
  const subjectSlug = String(params?.['subject-slug'] || '')
  return <ExercisePracticeRunner subjectSlug={subjectSlug} />
}
