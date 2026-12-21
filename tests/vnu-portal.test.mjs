import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const ROOT = process.cwd()

function loadTsModule(relPath) {
  const fullPath = path.join(ROOT, relPath)
  const src = fs.readFileSync(fullPath, 'utf8')
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  })
  const mod = { exports: {} }
  const fn = new Function('module', 'exports', 'require', outputText)
  fn(mod, mod.exports, () => ({}))
  return mod.exports
}

const portalUtils = loadTsModule('lib/portalUtils.ts')

test('VNU Portal: isExactVnuEmail enforces exact @vnu.edu.vn domain', () => {
  assert.equal(portalUtils.isExactVnuEmail('student@vnu.edu.vn'), true)
  assert.equal(portalUtils.isExactVnuEmail('23020001@VNU.EDU.VN'), true)
  assert.equal(portalUtils.isExactVnuEmail('  abc@vnu.edu.vn  '), true)
  assert.equal(portalUtils.isExactVnuEmail('student@uet.vnu.edu.vn'), false)
  assert.equal(portalUtils.isExactVnuEmail('student@fakevnu.edu.vn'), false)
  assert.equal(portalUtils.isExactVnuEmail('student@vnu.edu.vn.evil.com'), false)
  assert.equal(portalUtils.isExactVnuEmail('student@gmail.com'), false)
  assert.equal(portalUtils.isExactVnuEmail(''), false)
  assert.equal(portalUtils.isExactVnuEmail(null), false)
})

test('VNU Portal: isVerifiedVnuUser requires verified email or explicit admin role', () => {
  assert.equal(
    portalUtils.isVerifiedVnuUser({ email: 'sv@vnu.edu.vn', email_confirmed_at: '2026-01-01T00:00:00Z' }),
    true
  )
  assert.equal(
    portalUtils.isVerifiedVnuUser({ email: 'sv@vnu.edu.vn', confirmed_at: '2026-01-01T00:00:00Z' }),
    true
  )
  // Unverified VNU email MUST be denied
  assert.equal(portalUtils.isVerifiedVnuUser({ email: 'sv@vnu.edu.vn', email_confirmed_at: null }), false)
  // Non-VNU verified email MUST be denied without admin grant
  assert.equal(
    portalUtils.isVerifiedVnuUser({ email: 'user@gmail.com', email_confirmed_at: '2026-01-01T00:00:00Z' }),
    false
  )
  // Explicit admin/collab granted access
  assert.equal(
    portalUtils.isVerifiedVnuUser({ email: 'admin@gmail.com', email_confirmed_at: '2026-01-01T00:00:00Z' }, 'admin'),
    true
  )
  assert.equal(
    portalUtils.isVerifiedVnuUser({ email: 'editor@gmail.com' }, 'student', 'editor'),
    true
  )
})

test('VNU Portal: @vnu.edu.vn email does NOT grant admin role by itself', () => {
  assert.equal(portalUtils.hasPortalMinRole('student', 'editor'), false)
  assert.equal(portalUtils.hasPortalMinRole('student', 'admin'), false)
  assert.equal(portalUtils.hasPortalMinRole('editor', 'editor'), true)
  assert.equal(portalUtils.hasPortalMinRole('editor', 'admin'), false)
  assert.equal(portalUtils.hasPortalMinRole('admin', 'editor'), true)
  assert.equal(portalUtils.hasPortalMinRole('super_admin', 'super_admin'), true)
})

test('VNU Portal: computeWeightedGrade ignores ungraded items (never treats as 0)', () => {
  const result = portalUtils.computeWeightedGrade(
    [
      { id: '1', categoryId: 'tx', score: 9, maxScore: 10, isGraded: true, sourceType: 'senexam_practice' },
      { id: '2', categoryId: 'gk', score: 8, maxScore: 10, isGraded: true, sourceType: 'senexam_exam' },
      { id: '3', categoryId: 'ck', score: null, maxScore: 10, isGraded: false, sourceType: 'senexam_exam' },
    ],
    [
      { id: 'tx', name: 'Thường xuyên', weight: 20 },
      { id: 'gk', name: 'Giữa kỳ', weight: 20 },
      { id: 'ck', name: 'Cuối kỳ', weight: 60 },
    ]
  )
  assert.equal(result.gradedCount, 2)
  assert.equal(result.ungradedCount, 1)
  assert.equal(result.simpleAverage10, 8.5)
  assert.equal(result.weightedScore10, 8.5)
  assert.equal(result.effectiveWeight, 40)
  assert.equal(result.totalConfiguredWeight, 100)
})

test('VNU Portal: DEFAULT_FEPN_UTILITIES uses native Portal routes and marks admin tool', () => {
  const hrefs = new Set(portalUtils.DEFAULT_FEPN_UTILITIES.map((u) => u.href))
  for (const required of ['/cong-dong', '/portal/courses', '/portal/calendar', '/fepn-gpa', '/dhqghn-dashboard', '/nopquylop', '/baucu', '/portal-admin']) {
    assert.ok(hrefs.has(required), `Missing utility href: ${required}`)
  }
  const adminUtil = portalUtils.DEFAULT_FEPN_UTILITIES.find((u) => u.href === '/portal-admin')
  assert.equal(adminUtil.requiresAdmin, true)
})

test('VNU Portal: sanitizePortalUrl blocks javascript: and protocol-relative URLs', () => {
  assert.equal(portalUtils.sanitizePortalUrl('/portal/courses/1'), '/portal/courses/1')
  assert.equal(portalUtils.sanitizePortalUrl('https://senexam.me/new-exams/abc'), 'https://senexam.me/new-exams/abc')
  assert.equal(portalUtils.sanitizePortalUrl('javascript:alert(1)'), '')
  assert.equal(portalUtils.sanitizePortalUrl('//evil.example/x'), '')
})

test('VNU Portal: required routes exist and excluded features are absent', () => {
  const requiredRoutes = [
    'app/portal/page.tsx',
    'app/portal/courses/page.tsx',
    'app/portal/calendar/page.tsx',
    'app/portal/grades/page.tsx',
    'app/portal/notifications/page.tsx',
    'app/portal/community/page.tsx',
    'app/portal/courses/[id]/page.tsx',
    'app/portal/courses/[id]/announcements/page.tsx',
    'app/portal/courses/[id]/assignments/page.tsx',
    'app/portal/courses/[id]/discussions/page.tsx',
    'app/portal/courses/[id]/grades/page.tsx',
    'app/portal/courses/[id]/people/page.tsx',
    'app/portal/courses/[id]/files/page.tsx',
    'app/portal/courses/[id]/syllabus/page.tsx',
    'app/portal/courses/[id]/quizzes/page.tsx',
    'app/portal/courses/[id]/modules/page.tsx',
    'app/portal-admin/page.tsx',
    'app/portal-admin/courses/page.tsx',
    'app/portal-admin/users/page.tsx',
    'app/portal-admin/files/page.tsx',
    'app/portal-admin/quizzes/page.tsx',
    'app/portal-admin/grades/page.tsx',
    'app/portal-admin/migration/page.tsx',
    'app/portal-admin/settings/page.tsx',
    'migrations/028_vnu_portal_schema.sql',
  ]
  for (const rel of requiredRoutes) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing required file: ${rel}`)
  }

  const courseShell = fs.readFileSync(path.join(ROOT, 'components/portal/CourseWorkspaceShell.tsx'), 'utf8')
  for (const banned of ['Cộng tác', 'Class Notebook', 'Website UET', 'Dev Courses', 'Convert GIFT Moodle', 'GIFT to QTI']) {
    assert.ok(!courseShell.includes(banned), `Banned feature found in CourseWorkspaceShell: ${banned}`)
  }
})

test('VNU Portal: dashboard integrates VNU Portal card with strict access gating', () => {
  const dash = fs.readFileSync(path.join(ROOT, 'app/new-dashboard/page.tsx'), 'utf8')
  assert.ok(dash.includes("key: 'vnu-portal'"))
  assert.ok(dash.includes("href: '/portal'"))
  assert.ok(dash.includes('isVerifiedVnuUser'))
  assert.ok(dash.includes("if (item.key === 'vnu-portal' || item.key === 'dhqghn-dashboard')"))
})

test('VNU Portal: getPortalEmbedUrl and FEPN category helpers handle Drive, YouTube, PDF, and audio', () => {
  assert.equal(
    portalUtils.getPortalEmbedUrl('https://drive.google.com/file/d/1AbC_xyz123/view?usp=sharing'),
    'https://drive.google.com/file/d/1AbC_xyz123/preview'
  )
  assert.equal(
    portalUtils.getPortalEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0'
  )
  assert.equal(
    portalUtils.getPortalEmbedUrl('https://youtu.be/dQw4w9WgXcQ'),
    'https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0'
  )
  assert.equal(
    portalUtils.getPortalEmbedUrl('https://drive.google.com/open?id=1AbC_xyz123'),
    'https://drive.google.com/file/d/1AbC_xyz123/preview'
  )
  assert.equal(
    portalUtils.getPortalEmbedUrl('https://example.com/lecture.pdf', 'pdf', 'native'),
    'https://example.com/lecture.pdf#toolbar=1&navpanes=0'
  )
  assert.ok(
    portalUtils.getPortalEmbedUrl('https://example.com/lecture.pdf', 'pdf', 'gdocs').startsWith('https://docs.google.com/viewer?url=')
  )
  assert.equal(portalUtils.getPortalEmbedUrl('javascript:alert(1)'), '')

  assert.equal(portalUtils.getFepnCategoryLabel({ category: 'slides' }), 'Slide bài giảng')
  assert.equal(portalUtils.getFepnCategoryLabel({ category: 'exercises' }), 'Bài tập & Thực hành')
  assert.equal(portalUtils.getFepnCategoryLabel({ category: 'videos' }), 'Video bài giảng')
  assert.equal(portalUtils.getFepnCategoryLabel({ category: 'exams' }), 'Đề thi & Đề cương')
  assert.equal(portalUtils.isPortalAudioMaterial({ extra_info: '[AUDIO_RECORDING] Buoi 1' }), true)
  assert.equal(portalUtils.getFepnCategoryLabel({ file_type: 'audio' }), 'Ghi âm bài giảng')
})
