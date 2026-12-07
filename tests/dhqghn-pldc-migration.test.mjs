import test from 'node:test'
import assert from 'node:assert/strict'
import {
  gradeExerciseAnswerByOptionId,
  computeNextSrsSchedule,
  computeKnowledgeMasteryStatus,
  computeCoverageAlerts,
} from '../lib/dhqghnUtils.mjs'

test('gradeExerciseAnswerByOptionId grades single choice accurately even after option shuffling', () => {
  const question = { question_type: 'single_choice' }
  const originalOptions = [
    { id: 'opt-1', option_key: 'A', is_correct: false },
    { id: 'opt-2', option_key: 'B', is_correct: true },
    { id: 'opt-3', option_key: 'C', is_correct: false },
    { id: 'opt-4', option_key: 'D', is_correct: false },
  ]

  // User picks by UUID after client shuffle
  const hit = gradeExerciseAnswerByOptionId(question, originalOptions, 'opt-2')
  assert.equal(hit.isCorrect, true)
  assert.equal(hit.correctOptionId, 'opt-2')
  assert.equal(hit.correctAnswer, 'B')

  // Wrong UUID
  const miss = gradeExerciseAnswerByOptionId(question, originalOptions, 'opt-1')
  assert.equal(miss.isCorrect, false)

  // Legacy option_key fallback still works
  const legacyHit = gradeExerciseAnswerByOptionId(question, originalOptions, 'b')
  assert.equal(legacyHit.isCorrect, true)
})

test('gradeExerciseAnswerByOptionId grades multiple choice set equality by option ID', () => {
  const question = { question_type: 'multiple_choice' }
  const options = [
    { id: 'o1', option_key: 'A', is_correct: true },
    { id: 'o2', option_key: 'B', is_correct: false },
    { id: 'o3', option_key: 'C', is_correct: true },
  ]

  const exact = gradeExerciseAnswerByOptionId(question, options, ['o3', 'o1'])
  assert.equal(exact.isCorrect, true)
  assert.deepEqual(exact.correctOptionIds, ['o1', 'o3'])

  const partial = gradeExerciseAnswerByOptionId(question, options, ['o1'])
  assert.equal(partial.isCorrect, false)
})

test('computeNextSrsSchedule advances 1-3-7-14 days on correct and resets to 1 day on incorrect', () => {
  const nowMs = Date.parse('2026-12-08T00:00:00Z')

  const r1 = computeNextSrsSchedule(true, 1, 0, nowMs)
  assert.equal(r1.repetitions, 1)
  assert.equal(r1.intervalDays, 1)

  const r2 = computeNextSrsSchedule(true, r1.intervalDays, r1.repetitions, nowMs)
  assert.equal(r2.repetitions, 2)
  assert.equal(r2.intervalDays, 3)

  const r3 = computeNextSrsSchedule(true, r2.intervalDays, r2.repetitions, nowMs)
  assert.equal(r3.repetitions, 3)
  assert.equal(r3.intervalDays, 7)

  const r4 = computeNextSrsSchedule(true, r3.intervalDays, r3.repetitions, nowMs)
  assert.equal(r4.repetitions, 4)
  assert.equal(r4.intervalDays, 14)

  const reset = computeNextSrsSchedule(false, 7, 3, nowMs)
  assert.equal(reset.repetitions, 0)
  assert.equal(reset.intervalDays, 1)
})

test('computeKnowledgeMasteryStatus classifies mastery tiers accurately', () => {
  assert.equal(computeKnowledgeMasteryStatus({ hasRead: false, attemptsCount: 0 }), 'not_started')
  assert.equal(computeKnowledgeMasteryStatus({ hasRead: true, attemptsCount: 0 }), 'untested')
  assert.equal(
    computeKnowledgeMasteryStatus({ attemptsCount: 1, correctCount: 1, streak: 1 }),
    'needs_review'
  )
  assert.equal(
    computeKnowledgeMasteryStatus({ attemptsCount: 3, correctCount: 3, streak: 2 }),
    'mastered'
  )
  assert.equal(
    computeKnowledgeMasteryStatus({ attemptsCount: 3, correctCount: 3, streak: 2, isDueReview: true }),
    'due_review'
  )
})

test('computeCoverageAlerts flags gaps and trap units without apply questions', () => {
  const alerts = computeCoverageAlerts(
    [
      {
        id: 'ku-1',
        title: 'Kinh tế thị trường',
        unit_id: 'u1',
        verification_status: 'needs_verification',
        is_trap_prone: true,
      },
      {
        id: 'ku-2',
        title: 'Hiến pháp 2013',
        unit_id: 'u2',
        verification_status: 'verified',
        is_trap_prone: false,
      },
    ],
    [{ knowledge_unit_id: 'ku-2' }],
    [{ knowledge_unit_id: 'ku-2', cognitive_level: 'understand' }],
    [],
    [{ knowledge_unit_id: 'ku-2' }]
  )
  const a1 = alerts.find((a) => a.knowledgeUnitId === 'ku-1')
  assert.ok(a1)
  assert.equal(a1.issues.includes('Chưa có câu hỏi kiểm tra'), true)
  assert.equal(a1.issues.includes('Mục dễ nhầm nhưng chưa có câu vận dụng'), true)
  assert.equal(alerts.some((a) => a.knowledgeUnitId === 'ku-2'), false)
})
