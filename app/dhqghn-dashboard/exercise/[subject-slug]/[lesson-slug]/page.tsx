'use client'

import React from 'react'
import { useParams } from 'next/navigation'
import ExercisePracticeRunner from '@/components/dhqghn/ExercisePracticeRunner'

export default function DhqghnLessonExercisePage() {
  const params = useParams()
  const subjectSlug = String(params?.['subject-slug'] || '')
  const lessonSlug = String(params?.['lesson-slug'] || '')
  return <ExercisePracticeRunner subjectSlug={subjectSlug} initialLessonSlug={lessonSlug} />
}
