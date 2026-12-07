import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

import {
  slugifyVi,
  validateSafeRedirectUrl,
  sanitizeTheoryHtml,
  computeQuestionHash,
  parseBulkQuestions,
  gradeExerciseAnswer,
  hasMinRole,
  canManageDrafts,
  canPublishContent,
  canManageUsers,
  stripQuestionAnswersForStudent,
} from '../lib/dhqghnUtils.mjs'

test('ĐHQGHN [1]: slugifyVi, RBAC role rank & URL open-redirect protection', () => {
  assert.equal(slugifyVi('Nhà nước và Pháp luật đại cương'), 'nha-nuoc-va-phap-luat-dai-cuong')
  assert.equal(slugifyVi('Triết học Mác – Lênin'), 'triet-hoc-mac-lenin')

  assert.equal(canManageDrafts('student'), false)
  assert.equal(canManageDrafts('editor'), true)
  assert.equal(canPublishContent('editor'), false)
  assert.equal(canPublishContent('admin'), true)
  assert.equal(canManageUsers('admin'), false)
  assert.equal(canManageUsers('super_admin'), true)
  assert.equal(hasMinRole('super_admin', 'editor'), true)

  assert.equal(validateSafeRedirectUrl('/university-exams/abc-123').valid, true)
  assert.equal(validateSafeRedirectUrl('https://senexam.me/university-exams/abc').valid, true)
  assert.equal(validateSafeRedirectUrl('javascript:alert(1)').valid, false)
  assert.equal(validateSafeRedirectUrl('data:text/html,<script>1</script>').valid, false)
  assert.equal(validateSafeRedirectUrl('//evil.example/login').valid, false)
  assert.equal(validateSafeRedirectUrl('http://insecure.example/test').valid, false)
})

test('ĐHQGHN [2]: sanitizeTheoryHtml strips XSS vectors & computeQuestionHash detects duplicates', () => {
  const dirty = '<p>Nội dung</p><script>alert(1)</script><img src="x" onerror="alert(2)"><a href="javascript:void(0)">Link</a>'
  const clean = sanitizeTheoryHtml(dirty)
  assert.ok(!clean.includes('<script>'))
  assert.ok(!clean.includes('onerror'))
  assert.ok(!clean.includes('javascript:'))
  assert.ok(clean.includes('<p>Nội dung</p>'))

  const h1 = computeQuestionHash('Nhà nước ra đời khi nào?', [{ content_md: 'Có giai cấp' }, { content_md: 'Từ đầu' }])
  const h2 = computeQuestionHash('  nhà nước ra   đời khi nào? ', [{ content_md: 'Từ đầu' }, { content_md: 'có giai cấp' }])
  assert.equal(h1, h2)
})

test('ĐHQGHN [3]: parseBulkQuestions handles JSON & CSV with row validation and duplicate flags', () => {
  const jsonInput = JSON.stringify([
    {
      stem_md: 'Câu hỏi mẫu 1?',
      question_type: 'single_choice',
      options: [
        { option_key: 'A', content_md: 'Đáp án đúng', is_correct: true },
        { option_key: 'B', content_md: 'Đáp án sai', is_correct: false },
      ],
    },
    {
      stem_md: 'Câu hỏi mẫu 1?',
      question_type: 'single_choice',
      options: [
        { option_key: 'A', content_md: 'Đáp án đúng', is_correct: true },
        { option_key: 'B', content_md: 'Đáp án sai', is_correct: false },
      ],
    },
    { stem_md: '' },
  ])

  const res = parseBulkQuestions(jsonInput, 'json')
  assert.equal(res.items.length, 2)
  assert.equal(res.errors.length, 1)
  assert.equal(res.items[0].is_batch_duplicate, false)
  assert.equal(res.items[1].is_batch_duplicate, true)

  const csvInput = 'stem_md,question_type,option_a,option_b,correct_answer\n"Pháp luật mang tính cưỡng chế?",true_false,"Đúng","Sai",A'
  const csvRes = parseBulkQuestions(csvInput, 'csv')
  assert.equal(csvRes.errors.length, 0)
  assert.equal(csvRes.items.length, 1)
  assert.equal(csvRes.items[0].correct_answer_json, 'A')
})

test('ĐHQGHN [4]: gradeExerciseAnswer & stripQuestionAnswersForStudent prevent answer leaks', () => {
  const q = {
    id: 'q1',
    question_type: 'multiple_choice',
    stem_md: 'Chọn đáp án đúng',
    correct_answer_json: ['A', 'C'],
  }
  const opts = [
    { id: '1', option_key: 'A', content_md: 'A', is_correct: true, sort_order: 0 },
    { id: '2', option_key: 'B', content_md: 'B', is_correct: false, sort_order: 1 },
    { id: '3', option_key: 'C', content_md: 'C', is_correct: true, sort_order: 2 },
  ]

  const stripped = stripQuestionAnswersForStudent(q, opts)
  assert.equal('correct_answer_json' in stripped, false)
  assert.equal('is_correct' in stripped.options[0], false)

  assert.equal(gradeExerciseAnswer(q, opts, ['C', 'A']).isCorrect, true)
  assert.equal(gradeExerciseAnswer(q, opts, ['A']).isCorrect, false)
  assert.equal(gradeExerciseAnswer({ question_type: 'fill_blank', correct_answer_json: 'Hiến pháp 2013' }, [], 'hiến pháp 2013').isCorrect, true)
})

test('ĐHQGHN [5]: Routes, Middleware passthrough, Migration 025 & Admin Backend Security', () => {
  const requiredRoutes = [
    'app/dhqghn-dashboard/page.tsx',
    'app/dhqghn-dashboard/layout.tsx',
    'app/dhqghn-dashboard/theory/page.tsx',
    'app/dhqghn-dashboard/theory/[subject-slug]/page.tsx',
    'app/dhqghn-dashboard/theory/[subject-slug]/[lesson-slug]/page.tsx',
    'app/dhqghn-dashboard/exercise/page.tsx',
    'app/dhqghn-dashboard/exercise/[subject-slug]/page.tsx',
    'app/dhqghn-dashboard/exercise/[subject-slug]/[lesson-slug]/page.tsx',
    'app/dhqghn-dashboard/test/page.tsx',
    'app/dhqghn-dashboard/test/[subject-slug]/page.tsx',
    'app/dhqghn-dashboard/bookmarks/page.tsx',
    'app/dhqghn-dashboard/progress/page.tsx',
    'app/dhqghn-dashboard/admin/page.tsx',
    'app/dhqghn-dashboard/admin/subjects/page.tsx',
    'app/dhqghn-dashboard/admin/theory/page.tsx',
    'app/dhqghn-dashboard/admin/exercise/page.tsx',
    'app/dhqghn-dashboard/admin/test/page.tsx',
    'app/dhqghn-dashboard/admin/users/page.tsx',
    'app/dhqghn-dashboard/admin/settings/page.tsx',
  ]
  for (const rel of requiredRoutes) {
    assert.ok(fs.existsSync(path.join(process.cwd(), rel)), `Thiếu route: ${rel}`)
  }

  const mw = fs.readFileSync(path.join(process.cwd(), 'middleware.ts'), 'utf8')
  assert.ok(mw.includes("'/dhqghn-dashboard'"), 'Middleware phải passthrough /dhqghn-dashboard trên mobile')
  assert.ok(mw.includes("'/university-exams'"), 'Middleware phải passthrough /university-exams trên mobile')

  const sql = fs.readFileSync(path.join(process.cwd(), 'migrations/025_dhqghn_dashboard_vnu_schema.sql'), 'utf8')
  assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS public.vnu_subjects'))
  assert.ok(sql.includes('ENABLE ROW LEVEL SECURITY'))
  assert.ok(sql.includes('nha-nuoc-va-phap-luat-dai-cuong'))
  assert.ok(sql.includes('triet-hoc-mac-lenin'))

  const adminApis = [
    'app/api/dhqghn/admin/overview/route.ts',
    'app/api/dhqghn/admin/subjects/route.ts',
    'app/api/dhqghn/admin/units/route.ts',
    'app/api/dhqghn/admin/theory/route.ts',
    'app/api/dhqghn/admin/sources/route.ts',
    'app/api/dhqghn/admin/exercise/route.ts',
    'app/api/dhqghn/admin/exercise/import/route.ts',
    'app/api/dhqghn/admin/tests/route.ts',
    'app/api/dhqghn/admin/exams-picker/route.ts',
    'app/api/dhqghn/admin/users/route.ts',
    'app/api/dhqghn/admin/settings/route.ts',
    'app/api/dhqghn/admin/upload/route.ts',
  ]
  for (const rel of adminApis) {
    const src = fs.readFileSync(path.join(process.cwd(), rel), 'utf8')
    assert.ok(src.includes('requireDhqghnRole'), `Admin API ${rel} bắt buộc gọi requireDhqghnRole ở server`)
  }

  const pickerSrc = fs.readFileSync(path.join(process.cwd(), 'app/api/dhqghn/admin/exams-picker/route.ts'), 'utf8')
  assert.ok(pickerSrc.includes(".select('id, title, exam_type, duration, created_at')") && !pickerSrc.includes('exam_structure'), 'exams-picker tuyệt đối không trả về cấu trúc đề/đáp án')
})
