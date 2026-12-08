import test from 'node:test'
import assert from 'node:assert/strict'
import {
  stripVietnameseDiacritics,
  scoreVietnameseSearchMatch,
  selectCoveragePracticeQuestions,
  computeCoverageAlerts,
  computeQuestionHash,
} from '../lib/dhqghnUtils.mjs'
import { PLDC_SUPPLEMENTARY_QUESTIONS } from '../scripts/data/pldc-supplementary-questions.mjs'
import { balanceSupplementaryQuestionOptions } from '../scripts/enrich-pldc-coverage-and-theory.mjs'

test('stripVietnameseDiacritics and scoreVietnameseSearchMatch handle accented and unaccented queries with phrase priority', () => {
  assert.equal(stripVietnameseDiacritics('Nhà nước pháp quyền ĐHQGHN'), 'nha nuoc phap quyen dhqghn')

  const exactPhraseScore = scoreVietnameseSearchMatch(
    'Nhà nước pháp quyền XHCN Việt Nam tôn trọng Hiến pháp.',
    'nha nuoc phap quyen'
  )
  const splitTokenScore = scoreVietnameseSearchMatch(
    'Trong bài học về nhà nước, vấn đề quyền hạn và pháp lý rất quan trọng.',
    'nha nuoc phap quyen'
  )

  assert.ok(exactPhraseScore > splitTokenScore, `Expected ${exactPhraseScore} > ${splitTokenScore}`)
  assert.equal(scoreVietnameseSearchMatch('Quy phạm pháp luật', 'cố ý gián tiếp'), 0)
})

test('selectCoveragePracticeQuestions prioritizes untested KUs, diversifies levels/topics and avoids recent correct questions', () => {
  const kus = [
    { id: 'ku-tested-strong', title: 'Đã vững', is_trap_prone: false, verification_status: 'verified' },
    { id: 'ku-untested', title: 'Chưa kiểm tra', is_trap_prone: true, verification_status: 'verified' },
    { id: 'ku-weak', title: 'Yếu', is_trap_prone: false, verification_status: 'verified' },
  ]
  const questions = [
    { id: 'q-strong-1', cognitive_level: 'remember' },
    { id: 'q-untested-1', cognitive_level: 'remember' },
    { id: 'q-untested-2', cognitive_level: 'apply' },
    { id: 'q-weak-1', cognitive_level: 'understand' },
  ]
  const qMappings = [
    { question_id: 'q-strong-1', knowledge_unit_id: 'ku-tested-strong', cognitive_level: 'remember' },
    { question_id: 'q-untested-1', knowledge_unit_id: 'ku-untested', cognitive_level: 'remember' },
    { question_id: 'q-untested-2', knowledge_unit_id: 'ku-untested', cognitive_level: 'apply' },
    { question_id: 'q-weak-1', knowledge_unit_id: 'ku-weak', cognitive_level: 'understand' },
  ]

  const selected = selectCoveragePracticeQuestions({
    questions,
    knowledgeUnits: kus,
    questionMappings: qMappings,
    masteryMap: {
      'ku-tested-strong': { attempts_count: 5, mastery_score: 100, status: 'mastered' },
      'ku-weak': { attempts_count: 3, mastery_score: 33, status: 'needs_review' },
    },
    completedArticleIds: new Set(['art-1']),
    theoryMappings: [
      { knowledge_unit_id: 'ku-tested-strong', theory_article_id: 'art-1' },
      { knowledge_unit_id: 'ku-weak', theory_article_id: 'art-1' },
      { knowledge_unit_id: 'ku-untested', theory_article_id: 'art-2' },
    ],
    recentCorrectIds: new Set(['q-strong-1']),
    limit: 3,
  })

  assert.equal(selected.length, 3)
  // Untested KU & weak KU must appear before the mastered/recent question
  assert.ok(['q-untested-1', 'q-untested-2'].includes(selected[0].id))
  assert.equal(selected.some((q) => q.id === 'q-weak-1'), true)
  assert.equal(selected.some((q) => q.id === 'q-strong-1'), false)
})

test('PLDC supplementary question bank enforces uniqueness, balanced A/B/C/D keys and 9-part metadata', () => {
  const balanced = balanceSupplementaryQuestionOptions(PLDC_SUPPLEMENTARY_QUESTIONS)
  assert.ok(balanced.length >= 80, `Expected >= 80 supplementary questions, got ${balanced.length}`)

  const seenHashes = new Set()
  const ansCounts = [0, 0, 0, 0]

  for (const q of balanced) {
    assert.ok(q.legacy_id)
    assert.ok(q.kuSlug)
    assert.ok(['remember', 'understand', 'apply'].includes(q.cognitive_level))
    assert.equal(Array.isArray(q.options) && q.options.length === 4, true, `Expected 4 options on ${q.legacy_id}`)
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3)
    assert.ok(q.explanation_md && q.explanation_md.length > 20)
    assert.ok(q.distractor_notes_md && q.distractor_notes_md.length > 10)
    assert.ok(q.key_takeaway && q.key_takeaway.length > 10)
    assert.ok(q.source_citation && q.source_citation.length > 5)

    const optObjs = q.options.map((content_md, i) => ({ option_key: String.fromCharCode(65 + i), content_md }))
    const hash = computeQuestionHash(q.stem_md, optObjs)
    assert.equal(seenHashes.has(hash), false, `Duplicate question detected: ${q.legacy_id}`)
    seenHashes.add(hash)
    ansCounts[q.correctIndex]++
  }

  for (let i = 0; i < 4; i++) {
    const ratio = ansCounts[i] / balanced.length
    assert.ok(ratio >= 0.2 && ratio <= 0.3, `Skewed answer distribution at index ${i}: ${ansCounts[i]}/${balanced.length}`)
  }
})

test('computeCoverageAlerts keeps strict criteria and emits structured alert codes', () => {
  const alerts = computeCoverageAlerts(
    [
      { id: 'ku-missing', title: 'Missing all', unit_id: 'u1', is_trap_prone: true, verification_status: 'unverified' },
    ],
    [],
    [],
    [],
    []
  )
  assert.equal(alerts.length, 1)
  assert.deepEqual(alerts[0].codes.sort(), ['NO_QUESTIONS', 'NO_SOURCE', 'NO_THEORY', 'TRAP_NO_APPLY', 'UNVERIFIED'])
})
