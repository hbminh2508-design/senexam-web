/**
 * Idempotent Migration Script: PLĐC (`pldc-private/index.html`) -> ĐHQGHN Dashboard (`vnu_*` & `exams`)
 * Supports:
 *   node scripts/migrate-pldc-to-dhqghn.mjs --dry-run
 *   node scripts/migrate-pldc-to-dhqghn.mjs
 */

import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import { slugifyVi, computeQuestionHash } from '../lib/dhqghnUtils.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const IS_DRY_RUN = process.argv.includes('--dry-run')

function loadEnvLocal() {
  const envPath = path.join(ROOT_DIR, '.env.local')
  if (!fs.existsSync(envPath)) return
  for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eqIdx = line.indexOf('=')
    if (eqIdx <= 0) continue
    const k = line.slice(0, eqIdx).trim()
    let v = line.slice(eqIdx + 1).trim()
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1)
    }
    if (!process.env[k]) process.env[k] = v
  }
}

loadEnvLocal()

const LEGAL_DOC_DEFS = [
  {
    code: 'HP-2013',
    title: 'Hiến pháp nước Cộng hòa xã hội chủ nghĩa Việt Nam năm 2013',
    short_title: 'Hiến pháp 2013',
    doc_type: 'constitution',
    issuing_body: 'Quốc hội',
    issue_date: '2013-11-28',
    effective_date: '2014-01-01',
    official_source_url: 'https://vbpl.vn/TW/Pages/vbpq-toanvan.aspx?ItemID=32801',
    version_label: 'Bản gốc 2013 (đối chiếu tài liệu học phần)',
    effective_status: 'in_force',
    diff_warning: '',
  },
  {
    code: 'BLDS-2015',
    title: 'Bộ luật Dân sự năm 2015 (Luật số 91/2015/QH13)',
    short_title: 'Bộ luật Dân sự 2015',
    doc_type: 'code',
    issuing_body: 'Quốc hội',
    issue_date: '2015-11-24',
    effective_date: '2017-01-01',
    official_source_url: 'https://vbpl.vn/TW/Pages/vbpq-toanvan.aspx?ItemID=95942',
    version_label: 'BLDS 2015 hiện hành',
    effective_status: 'in_force',
    diff_warning: '',
  },
  {
    code: 'BLHS-2015',
    title: 'Bộ luật Hình sự năm 2015 (sửa đổi, bổ sung năm 2017)',
    short_title: 'Bộ luật Hình sự 2015/2017',
    doc_type: 'code',
    issuing_body: 'Quốc hội',
    issue_date: '2015-11-27',
    effective_date: '2018-01-01',
    official_source_url: 'https://vbpl.vn/TW/Pages/vbpq-toanvan.aspx?ItemID=123029',
    version_label: 'BLHS 2015 sửa đổi 2017',
    effective_status: 'in_force',
    diff_warning: '',
  },
  {
    code: 'LTCCQDP-2025',
    title: 'Luật Tổ chức chính quyền địa phương',
    short_title: 'Luật Tổ chức CQĐP',
    doc_type: 'law',
    issuing_body: 'Quốc hội',
    issue_date: '2025-02-19',
    effective_date: '2025-03-01',
    official_source_url: 'https://vbpl.vn',
    version_label: 'Cập nhật 2025 (lưu ý slide cũ)',
    effective_status: 'amended',
    diff_warning:
      'Tài liệu học phần lưu ý danh mục văn bản/mô hình chính quyền địa phương trong slide cũ có thể khác bản cập nhật năm 2025. Cần đối chiếu theo phiên bản bài giảng áp dụng.',
  },
]

const LEGAL_ARTICLES_SEED = [
  { docCode: 'HP-2013', num: 'Điều 2', citeKey: 'HP2013-D2', title: 'Bản chất Nhà nước pháp quyền XHCN Việt Nam', note: 'Xác định Nhà nước CHXHCN Việt Nam là Nhà nước pháp quyền XHCN của Nhân dân, do Nhân dân, vì Nhân dân.' },
  { docCode: 'HP-2013', num: 'Điều 3', citeKey: 'HP2013-D3', title: 'Trách nhiệm của Nhà nước đối với quyền con người, quyền công dân', note: 'Nhà nước bảo đảm và phát huy quyền làm chủ của Nhân dân; công nhận, tôn trọng, bảo vệ và bảo đảm quyền con người, quyền công dân.' },
  { docCode: 'HP-2013', num: 'Điều 4', citeKey: 'HP2013-D4', title: 'Vai trò lãnh đạo của Đảng Cộng sản Việt Nam', note: 'Ghi nhận vai trò lãnh đạo của Đảng Cộng sản Việt Nam đối với Nhà nước và xã hội; các tổ chức và đảng viên hoạt động trong khuôn khổ Hiến pháp và pháp luật.' },
  { docCode: 'HP-2013', num: 'Điều 6', citeKey: 'HP2013-D6', title: 'Dân chủ trực tiếp và dân chủ đại diện', note: 'Nhân dân thực hiện quyền lực nhà nước bằng dân chủ trực tiếp và bằng dân chủ đại diện thông qua Quốc hội, HĐND và các cơ quan khác của Nhà nước.' },
  { docCode: 'HP-2013', num: 'Điều 8', citeKey: 'HP2013-D8', title: 'Tổ chức và hoạt động theo Hiến pháp và pháp luật', note: 'Nhà nước được tổ chức và hoạt động theo Hiến pháp và pháp luật, quản lý xã hội bằng Hiến pháp và pháp luật.' },
  { docCode: 'HP-2013', num: 'Điều 14', citeKey: 'HP2013-D14', title: 'Nguyên tắc công nhận và hạn chế quyền con người, quyền công dân', note: 'Quyền con người, quyền công dân chỉ có thể bị hạn chế theo quy định của luật trong trường hợp cần thiết vì lý do quốc phòng, an ninh, trật tự, đạo đức, sức khỏe cộng đồng (Khoản 2).' },
  { docCode: 'HP-2013', num: 'Điều 16', citeKey: 'HP2013-D16', title: 'Bình đẳng trước pháp luật', note: 'Mọi người đều bình đẳng trước pháp luật; không ai bị phân biệt đối xử trong đời sống chính trị, dân sự, kinh tế, văn hóa, xã hội.' },
  { docCode: 'HP-2013', num: 'Điều 19', citeKey: 'HP2013-D19', title: 'Quyền sống', note: 'Mọi người có quyền sống; tính mạng con người được pháp luật bảo hộ.' },
  { docCode: 'HP-2013', num: 'Điều 28', citeKey: 'HP2013-D28', title: 'Quyền tham gia quản lý nhà nước và xã hội', note: 'Công dân có quyền tham gia quản lý nhà nước và xã hội, tham gia thảo luận và kiến nghị với cơ quan nhà nước.' },
  { docCode: 'HP-2013', num: 'Điều 61', citeKey: 'HP2013-D61', title: 'Phát triển giáo dục', note: 'Được trích dẫn trong tài liệu ôn tập về chính sách và nghĩa vụ đối với giáo dục.' },
  { docCode: 'HP-2013', num: 'Điều 62', citeKey: 'HP2013-D62', title: 'Phát triển khoa học và công nghệ', note: 'Được trích dẫn trong tài liệu ôn tập gắn với chính sách phát triển khoa học – công nghệ.' },
  { docCode: 'HP-2013', num: 'Điều 69', citeKey: 'HP2013-D69', title: 'Vị trí, tính chất và chức năng của Quốc hội', note: 'Quốc hội là cơ quan đại biểu cao nhất của Nhân dân, cơ quan quyền lực nhà nước cao nhất của nước CHXHCN Việt Nam.' },
  { docCode: 'HP-2013', num: 'Điều 72', citeKey: 'HP2013-D72', title: 'Vai trò và quyền hạn của Chủ tịch Quốc hội', note: 'Chủ tịch Quốc hội chủ tọa các phiên họp của Quốc hội, ký chứng thực Hiến pháp, luật, nghị quyết của Quốc hội.' },
  { docCode: 'HP-2013', num: 'Điều 73', citeKey: 'HP2013-D73', title: 'Ủy ban thường vụ Quốc hội', note: 'Cơ quan thường trực của Quốc hội.' },
  { docCode: 'HP-2013', num: 'Điều 86', citeKey: 'HP2013-D86', title: 'Vị trí của Chủ tịch nước', note: 'Chủ tịch nước là người đứng đầu Nhà nước, thay mặt nước CHXHCN Việt Nam về đối nội và đối ngoại.' },
  { docCode: 'HP-2013', num: 'Điều 94', citeKey: 'HP2013-D94', title: 'Vị trí và chức năng của Chính phủ', note: 'Chính phủ là cơ quan hành chính nhà nước cao nhất, thực hiện quyền hành pháp, là cơ quan chấp hành của Quốc hội.' },
  { docCode: 'HP-2013', num: 'Điều 102', citeKey: 'HP2013-D102', title: 'Tòa án nhân dân và quyền tư pháp', note: 'Tòa án nhân dân là cơ quan xét xử của nước CHXHCN Việt Nam, thực hiện quyền tư pháp.' },
  { docCode: 'HP-2013', num: 'Điều 103', citeKey: 'HP2013-D103', title: 'Nguyên tắc xét xử độc lập và chỉ tuân theo pháp luật', note: 'Thẩm phán, Hội thẩm xét xử độc lập và chỉ tuân theo pháp luật; nghiêm cấm cơ quan, tổ chức, cá nhân can thiệp vào việc xét xử.' },
  { docCode: 'HP-2013', num: 'Điều 107', citeKey: 'HP2013-D107', title: 'Viện kiểm sát nhân dân', note: 'Thực hành quyền công tố, kiểm sát hoạt động tư pháp.' },
  { docCode: 'LTCCQDP-2025', num: 'Điều 110', citeKey: 'HP2013-D110', title: 'Đơn vị hành chính và chính quyền địa phương', note: 'Cần đối chiếu giữa Điều 110 Hiến pháp sửa đổi và Luật Tổ chức chính quyền địa phương cập nhật 2025 theo ghi chú trong học liệu.' },
  { docCode: 'HP-2013', num: 'Điều 113', citeKey: 'HP2013-D113', title: 'Hội đồng nhân dân', note: 'Hội đồng nhân dân là cơ quan quyền lực nhà nước ở địa phương, đại diện cho ý chí, nguyện vọng và quyền làm chủ của Nhân dân địa phương.' },
  { docCode: 'HP-2013', num: 'Điều 114', citeKey: 'HP2013-D114', title: 'Ủy ban nhân dân', note: 'Ủy ban nhân dân ở cấp chính quyền địa phương do HĐND cùng cấp bầu, là cơ quan chấp hành của HĐND, cơ quan hành chính nhà nước ở địa phương.' },
  { docCode: 'HP-2013', num: 'Điều 119', citeKey: 'HP2013-D119', title: 'Hiệu lực tối cao của Hiến pháp và bảo vệ Hiến pháp', note: 'Hiến pháp là luật cơ bản của nước CHXHCN Việt Nam, có hiệu lực pháp lý cao nhất; mọi văn bản pháp luật khác phải phù hợp với Hiến pháp.' },
  { docCode: 'BLDS-2015', num: 'Điều 5', citeKey: 'BLDS2015-D5', title: 'Áp dụng tập quán', note: 'Khi phát sinh quan hệ thuộc phạm vi điều chỉnh của pháp luật dân sự mà các bên không có thỏa thuận và pháp luật không có quy định thì có thể áp dụng tập quán (không trái nguyên tắc cơ bản).' },
  { docCode: 'BLDS-2015', num: 'Điều 6', citeKey: 'BLDS2015-D6', title: 'Áp dụng tương tự pháp luật', note: 'Khi không có thỏa thuận, không có quy định trực tiếp và không có tập quán thì áp dụng tương tự pháp luật; nếu vẫn không thể áp dụng thì áp dụng nguyên tắc cơ bản, án lệ, lẽ công bằng.' },
  { docCode: 'BLHS-2015', num: 'Điều 10', citeKey: 'BLHS2015-D10', title: 'Lỗi cố ý trong Bộ luật Hình sự', note: 'Được trích dẫn trong Bài 5 để phân biệt lỗi cố ý trực tiếp, cố ý gián tiếp (Điều 10) với lỗi vô ý (Điều 11).' },
]

function decorateWithLegalLinks(text) {
  let out = String(text || '')
  const replacements = [
    [/\bĐiều 119\b/g, '[Điều 119 Hiến pháp](#law:HP2013-D119)'],
    [/\bĐiều 114\b/g, '[Điều 114 Hiến pháp](#law:HP2013-D114)'],
    [/\bĐiều 113\b/g, '[Điều 113 Hiến pháp](#law:HP2013-D113)'],
    [/\bĐiều 110\b/g, '[Điều 110](#law:HP2013-D110)'],
    [/\bĐiều 107\b/g, '[Điều 107 Hiến pháp](#law:HP2013-D107)'],
    [/\bĐiều 103\b/g, '[Điều 103 Hiến pháp](#law:HP2013-D103)'],
    [/\bĐiều 102\b/g, '[Điều 102 Hiến pháp](#law:HP2013-D102)'],
    [/\bĐiều 94\b/g, '[Điều 94 Hiến pháp](#law:HP2013-D94)'],
    [/\bĐiều 86\b/g, '[Điều 86 Hiến pháp](#law:HP2013-D86)'],
    [/\bĐiều 73\b/g, '[Điều 73 Hiến pháp](#law:HP2013-D73)'],
    [/\bĐiều 72\b/g, '[Điều 72 Hiến pháp](#law:HP2013-D72)'],
    [/\bĐiều 69\b/g, '[Điều 69 Hiến pháp](#law:HP2013-D69)'],
    [/\bĐiều 28\b/g, '[Điều 28 Hiến pháp](#law:HP2013-D28)'],
    [/\bĐiều 19\b/g, '[Điều 19 Hiến pháp](#law:HP2013-D19)'],
    [/\bĐiều 16\b/g, '[Điều 16 Hiến pháp](#law:HP2013-D16)'],
    [/\bĐiều 14\b/g, '[Điều 14 Hiến pháp](#law:HP2013-D14)'],
    [/\bĐiều 8\b/g, '[Điều 8 Hiến pháp](#law:HP2013-D8)'],
    [/\bĐiều 6\b(?![\s–-]*BLDS)/g, '[Điều 6 Hiến pháp](#law:HP2013-D6)'],
    [/\bĐiều 5(?=\s*[–-]\s*6\s*BLDS)/g, '[Điều 5](#law:BLDS2015-D5)'],
    [/\bĐiều 4\b/g, '[Điều 4 Hiến pháp](#law:HP2013-D4)'],
    [/\bĐiều 3\b/g, '[Điều 3 Hiến pháp](#law:HP2013-D3)'],
    [/\bĐiều 2\b/g, '[Điều 2 Hiến pháp](#law:HP2013-D2)'],
    [/\bĐiều 10(?=[–-]11)/g, '[Điều 10](#law:BLHS2015-D10)'],
  ]
  for (const [regex, rep] of replacements) {
    out = out.replace(regex, rep)
  }
  return out
}

function findMatchingCiteKeys(text) {
  const keys = []
  for (const item of LEGAL_ARTICLES_SEED) {
    const numOnly = item.num.replace('Điều ', '')
    const re = new RegExp(`\\bĐiều\\s+${numOnly}\\b`, 'i')
    if (re.test(text || '')) keys.push(item.citeKey)
  }
  return [...new Set(keys)]
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error('Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong .env.local')
  }

  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

  console.log(`=== PLĐC -> ĐHQGHN DASHBOARD MIGRATION (${IS_DRY_RUN ? 'DRY-RUN' : 'LIVE EXECUTION'}) ===`)

  // 1. Download legacy pldc-private/index.html
  const { data: blob, error: dlErr } = await db.storage.from('pldc-private').download('index.html')
  if (dlErr || !blob) {
    throw new Error(`Không tải được pldc-private/index.html: ${dlErr?.message}`)
  }
  const html = await blob.text()
  const lines = html.split('\n')

  const dataNames = [
    'pdf', 'lms', 'topics', 'lessons', 'summaries', 'questions',
    'lesson5Slides', 'lesson5Theory', 'theoryOfficial', 'theoryMirror',
    'theoryPractice', 'theoryCorrection', 'theoryWeeks', 'theoryChapters',
    'practiceRows', 'additionalQuestions', 'deckNames', 'levels',
  ]
  const dataSlice =
    lines.slice(41, 3887).join('\n') +
    '\n' +
    lines.slice(3891, 3894).join('\n') +
    '\n;globalThis.__EXPORT = { ' +
    dataNames.join(', ') +
    ' };'
  const sandbox = {}
  vm.runInNewContext(dataSlice, sandbox)
  const D = sandbox.__EXPORT

  const allLegacyQuestions = [...D.questions, ...D.additionalQuestions]
  const totalSections = D.theoryChapters.reduce((s, c) => s + c.sections.length, 0)
  console.log('Pre-migration inventory:', {
    chapters: D.theoryChapters.length,
    sections: totalSections,
    summaries: D.summaries.length,
    questions: allLegacyQuestions.length,
    decks: D.deckNames.length,
  })

  if (IS_DRY_RUN) {
    console.log('Dry-run completed cleanly. No writes performed.')
    return
  }

  // 2. Ensure Subject 'pldc'
  let { data: subject } = await db
    .from('vnu_subjects')
    .select('*')
    .in('slug', ['pldc', 'nha-nuoc-va-phap-luat-dai-cuong'])
    .maybeSingle()

  if (!subject) {
    const { data: created, error: subErr } = await db
      .from('vnu_subjects')
      .insert({
        slug: 'pldc',
        name: 'Nhà nước và Pháp luật đại cương',
        short_name: 'PLĐC',
        code: 'THL1057',
        icon: 'scale',
        description:
          'Học phần đại cương về lý luận chung nhà nước, pháp luật, hệ thống pháp luật Việt Nam và phòng chống tham nhũng.',
        unit_label: 'Bài',
        status: 'published',
        enable_theory: true,
        enable_exercise: true,
        enable_test: true,
        sort_order: 1,
      })
      .select()
      .single()
    if (subErr) throw subErr
    subject = created
  } else {
    const { data: updated, error: updErr } = await db
      .from('vnu_subjects')
      .update({
        slug: 'pldc',
        name: 'Nhà nước và Pháp luật đại cương',
        short_name: 'PLĐC',
        code: 'THL1057',
        icon: 'scale',
        unit_label: 'Bài',
        status: 'published',
        enable_theory: true,
        enable_exercise: true,
        enable_test: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', subject.id)
      .select()
      .single()
    if (updErr) throw updErr
    subject = updated
  }
  const subjectId = subject.id
  console.log('1. Subject ready:', subject.slug, subjectId)

  // 3. Upsert 5 Units + 2 Coming Soon Units
  const unitDefs = [
    ...D.theoryChapters.map((ch) => ({
      slug: `bai-${ch.lesson}`,
      title: ch.title,
      unit_type: 'lesson',
      description: `${ch.weeks} · Nguồn: ${ch.source}`,
      sort_order: ch.lesson,
      status: 'published',
    })),
    {
      slug: 'bai-6',
      title: 'Một số ngành luật trong hệ thống pháp luật Việt Nam',
      unit_type: 'lesson',
      description: 'Đang đối chiếu nguồn tài liệu để biên soạn (Coming soon)',
      sort_order: 6,
      status: 'draft',
    },
    {
      slug: 'on-tap-cuoi-ky',
      title: 'Tổng ôn học phần & Ôn tập cuối kỳ',
      unit_type: 'review',
      description: 'Đang đối chiếu nguồn tài liệu tổng ôn cuối kỳ (Coming soon)',
      sort_order: 7,
      status: 'draft',
    },
  ]

  const unitBySlug = {}
  const unitByLessonNum = {}
  for (const u of unitDefs) {
    const { data: uRow, error: uErr } = await db
      .from('vnu_units')
      .upsert(
        {
          subject_id: subjectId,
          slug: u.slug,
          title: u.title,
          unit_type: u.unit_type,
          description: u.description,
          sort_order: u.sort_order,
          status: u.status,
          deleted_at: null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'subject_id,slug' }
      )
      .select()
      .single()
    if (uErr) throw uErr
    unitBySlug[u.slug] = uRow
    if (u.sort_order <= 6) unitByLessonNum[u.sort_order] = uRow
  }
  console.log('2. Units upserted:', Object.keys(unitBySlug).length)

  // 4. Upsert Sources cleanly (check by title + subject_id)
  const sourceSeeds = [
    {
      title: 'On-tap-Nha-nuoc-va-Phap-luat-dai-cuong.pdf',
      author_or_org: 'Tài liệu ôn tập PLĐC (PDF gốc tr. 1–37)',
      url_or_file: D.pdf,
      knowledge_scope: 'Trang 1–7 hệ thống kiến thức; Trang 8–32 năm đề; Trang 33–37 đáp án và giải thích (Bài 1–4).',
      verification_status: 'verified',
      license_note: 'Tài liệu ôn tập lưu hành nội bộ phục vụ sinh viên đối chiếu.',
    },
    {
      title: 'Lớp học Nhà nước và Pháp luật đại cương — LMS VNU',
      author_or_org: 'LMS ĐHQGHN',
      url_or_file: D.lms,
      knowledge_scope: 'Lịch và mục lục Bài 1–5, bài đọc 1.3, 2.2.2, 3.1, 3.3 và hai bộ slide Bài 5.',
      verification_status: 'official_syllabus',
      license_note: 'Đường dẫn mở LMS cho sinh viên đã được cấp quyền truy cập học phần.',
    },
    {
      title: 'Giá trị của pháp luật trong việc điều chỉnh quan hệ xã hội',
      author_or_org: 'Bài đọc bắt buộc Bài 3 (LMS 3.3)',
      url_or_file: 'https://cdnlms.vnu.edu.vn/dhqg.file.api/uploads/lms/document/admin/20240301/tmpleuuq5_2-gia-tri-cua-phap-luat.pdf',
      knowledge_scope: 'Bài 3 · Mục 3.3 LMS',
      verification_status: 'official_syllabus',
      license_note: 'Bài đọc bắt buộc trên LMS VNU.',
    },
    {
      title: 'Bàn về án lệ và việc áp dụng án lệ ở Việt Nam',
      author_or_org: 'Bài đọc bắt buộc Bài 3 (LMS 3.3)',
      url_or_file: 'https://cdnlms.vnu.edu.vn/dhqg.file.api/uploads/lms/document/admin/20240301/tmpqq6lyc_4-ban-ve-an-le.pdf',
      knowledge_scope: 'Bài 3 · Mục 3.3 LMS',
      verification_status: 'official_syllabus',
      license_note: 'Bài đọc bắt buộc trên LMS VNU.',
    },
    {
      title: 'Mở rộng nguồn pháp luật đảm bảo quyền tiếp cận công lý tại Việt Nam',
      author_or_org: 'Bài đọc bắt buộc Bài 3 (LMS 3.3)',
      url_or_file: 'https://cdnlms.vnu.edu.vn/dhqg.file.api/uploads/lms/document/admin/20240301/tmpalcsgo_8-mo-rong-nguon-phap.pdf',
      knowledge_scope: 'Bài 3 · Mục 3.3 LMS',
      verification_status: 'official_syllabus',
      license_note: 'Bài đọc bắt buộc trên LMS VNU.',
    },
  ]

  const { data: existingSources } = await db
    .from('vnu_sources')
    .select('*')
    .eq('subject_id', subjectId)
  const sourceByTitle = {}
  for (const ex of existingSources || []) sourceByTitle[ex.title] = ex

  for (const s of sourceSeeds) {
    if (!sourceByTitle[s.title]) {
      const { data: created, error: sErr } = await db
        .from('vnu_sources')
        .insert({ ...s, subject_id: subjectId })
        .select()
        .single()
      if (sErr) throw sErr
      sourceByTitle[s.title] = created
    }
  }
  const allSourceIds = Object.values(sourceByTitle).map((s) => s.id)
  console.log('3. Sources ready:', allSourceIds.length)

  // 5. Upsert Legal Documents, Versions & Articles
  const docByCode = {}
  const versionByDocCode = {}
  for (const d of LEGAL_DOC_DEFS) {
    const { data: docRow, error: dErr } = await db
      .from('vnu_legal_documents')
      .upsert(
        {
          subject_id: subjectId,
          code: d.code,
          title: d.title,
          short_title: d.short_title,
          doc_type: d.doc_type,
          issuing_body: d.issuing_body,
          issue_date: d.issue_date,
          effective_date: d.effective_date,
          official_source_url: d.official_source_url,
          status: 'published',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'code' }
      )
      .select()
      .single()
    if (dErr) throw dErr
    docByCode[d.code] = docRow

    const { data: verRow, error: vErr } = await db
      .from('vnu_legal_document_versions')
      .upsert(
        {
          document_id: docRow.id,
          version_label: d.version_label,
          is_course_version: true,
          is_current_law: d.effective_status === 'in_force',
          effective_status: d.effective_status,
          diff_warning: d.diff_warning,
          effective_date: d.effective_date,
        },
        { onConflict: 'document_id,version_label' }
      )
      .select()
      .single()
    if (vErr) throw vErr
    versionByDocCode[d.code] = verRow
  }

  const legalArticleByCiteKey = {}
  for (const a of LEGAL_ARTICLES_SEED) {
    const doc = docByCode[a.docCode]
    const ver = versionByDocCode[a.docCode]
    const { data: artRow, error: aErr } = await db
      .from('vnu_legal_articles')
      .upsert(
        {
          document_id: doc.id,
          version_id: ver.id,
          cite_key: a.citeKey,
          article_number: a.num,
          article_title: a.title,
          full_text: '',
          study_explanation: a.note,
          verification_status: 'needs_verification',
          official_url: doc.official_source_url,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'cite_key' }
      )
      .select()
      .single()
    if (aErr) throw aErr
    legalArticleByCiteKey[a.citeKey] = artRow
  }
  console.log('4. Legal docs & articles ready:', Object.keys(legalArticleByCiteKey).length)

  // Group `summaries` by lesson number using D.topics
  const summariesByLesson = { 1: [], 2: [], 3: [], 4: [], 5: [] }
  for (const row of D.summaries) {
    const [topicCode, concept, core, signs, contrast, hint] = row
    const lessonNum = D.topics[topicCode]?.[1] || 1
    summariesByLesson[lessonNum]?.push({ topicCode, concept, core, signs, contrast, hint })
  }

  // 6. Upsert Theory Articles (Bài 1..5), Knowledge Units (34), Learning Objectives, Editorial Highlights & Legal References
  const contrastsSet = new Set([
    'people-power', 'rights', 'central', 'regime', 'legal-nature',
    'authority', 'civil-fallback', 'elements', 'fault',
  ])
  const theoryArticleByLesson = {}
  const kuBySectionId = {}
  const kuByTopicCode = {}

  let kuGlobalOrder = 0

  for (const ch of D.theoryChapters) {
    const unitRow = unitByLessonNum[ch.lesson]
    const mdParts = []
    mdParts.push(`> **Phạm vi & Nguồn đối chiếu:** ${ch.weeks} • ${ch.source}`)

    const editorialItems = []
    const articleCitedKeys = new Set()

    for (let sIdx = 0; sIdx < ch.sections.length; sIdx++) {
      const [secId, secTitle, items] = ch.sections[sIdx]
      mdParts.push(`## ${secTitle}`)

      for (let pIdx = 0; pIdx < items.length; pIdx++) {
        const [bodyText, noteText, noteKind] = items[pIdx]
        const linkedText = decorateWithLegalLinks(bodyText)
        findMatchingCiteKeys(bodyText).forEach((k) => articleCitedKeys.add(k))

        mdParts.push(linkedText)
        if (noteText) {
          const kindLabel =
            noteKind === 'official' ? 'Tài liệu gốc / LMS' : noteKind === 'practice' ? 'Đề luyện tập' : 'PDF ôn tập'
          mdParts.push(`> **Căn cứ (${kindLabel}):** ${noteText}`)
        }

        // Preserve original suggested cues (`theoryCue`) -> highlight_type = 'focus' | 'trap'
        const isCue = pIdx === 0 || (pIdx === 1 && contrastsSet.has(secId))
        if (isCue) {
          const isTrap = pIdx === 1 && contrastsSet.has(secId)
          editorialItems.push({
            secId,
            highlight_type: isTrap ? 'trap' : 'focus',
            excerpt: bodyText.slice(0, 320),
            reason: isTrap
              ? 'Nội dung đối chiếu / dễ nhầm khi làm câu hỏi Đúng – Sai'
              : 'Kiến thức nền tảng trọng tâm của mục (từ hệ thống gợi ý gốc)',
            evidence_label: noteText || ch.source,
          })
        }
      }
    }

    // Append structured concept comparison table from `summaries` matching this lesson
    const lessonSummaries = summariesByLesson[ch.lesson] || []
    if (lessonSummaries.length > 0) {
      mdParts.push('## Bảng tổng hợp & phân biệt khái niệm trọng tâm')
      mdParts.push('| Khái niệm | Nội dung cốt lõi | Dấu hiệu nhận biết | Điểm phân biệt / So sánh | Mẹo ghi nhớ |')
      mdParts.push('| --- | --- | --- | --- | --- |')
      for (const sm of lessonSummaries) {
        const escCell = (v) => String(v || '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
        mdParts.push(
          `| ${escCell(sm.concept)} | ${escCell(sm.core)} | ${escCell(sm.signs)} | ${escCell(sm.contrast)} | ${escCell(sm.hint)} |`
        )
        editorialItems.push({
          secId: null,
          highlight_type: 'trap',
          excerpt: `${sm.concept}: ${sm.contrast}`,
          reason: 'Bảng phân biệt khái niệm dễ nhầm lẫn trong học phần',
          evidence_label: sm.hint || ch.source,
        })
      }
    }

    // Add legal highlight entries for every cited article in this chapter
    for (const citeKey of articleCitedKeys) {
      const la = legalArticleByCiteKey[citeKey]
      if (la) {
        editorialItems.push({
          secId: null,
          highlight_type: 'legal',
          excerpt: `${la.article_number} (${la.article_title}): ${la.study_explanation}`,
          reason: 'Căn cứ pháp luật được trích dẫn trực tiếp trong bài học',
          evidence_label: la.cite_key,
        })
      }
    }

    const articlePayload = {
      subject_id: subjectId,
      unit_id: unitRow.id,
      slug: `bai-${ch.lesson}`,
      legacy_id: `lesson-${ch.lesson}`,
      title: `Bài ${ch.lesson}: ${ch.title}`,
      summary: `${ch.weeks} • ${ch.sections.length} đề mục kiến thức và bảng tổng hợp khái niệm từ tài liệu PLĐC.`,
      content_md: mdParts.join('\n\n'),
      editorial_highlights: editorialItems.slice(0, 12).map((h) => h.excerpt),
      source_ids: allSourceIds,
      reading_time_minutes: Math.max(8, ch.sections.length * 2),
      status: 'published',
      sort_order: ch.lesson,
      published_at: new Date().toISOString(),
      deleted_at: null,
      updated_at: new Date().toISOString(),
    }

    const { data: artRow, error: artErr } = await db
      .from('vnu_theory_articles')
      .upsert(articlePayload, { onConflict: 'subject_id,slug' })
      .select()
      .single()
    if (artErr) throw artErr
    theoryArticleByLesson[ch.lesson] = artRow

    // Create Knowledge Units for every section in this lesson
    const lessonTopicCodes = Object.entries(D.topics)
      .filter(([, meta]) => meta[1] === ch.lesson)
      .map(([code]) => code)

    for (let sIdx = 0; sIdx < ch.sections.length; sIdx++) {
      const [secId, secTitle, items] = ch.sections[sIdx]
      kuGlobalOrder++
      const matchedTopic = lessonTopicCodes[sIdx % Math.max(1, lessonTopicCodes.length)] || ''
      const { data: kuRow, error: kuErr } = await db
        .from('vnu_knowledge_units')
        .upsert(
          {
            subject_id: subjectId,
            unit_id: unitRow.id,
            legacy_section_id: secId,
            topic_code: matchedTopic,
            slug: `bai-${ch.lesson}-${secId}`,
            title: secTitle,
            summary: items?.[0]?.[0]?.slice(0, 200) || '',
            is_trap_prone: contrastsSet.has(secId),
            verification_status: 'verified',
            status: 'published',
            sort_order: kuGlobalOrder,
            deleted_at: null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'subject_id,slug' }
        )
        .select()
        .single()
      if (kuErr) throw kuErr
      kuBySectionId[secId] = kuRow
      if (matchedTopic && !kuByTopicCode[matchedTopic]) {
        kuByTopicCode[matchedTopic] = kuRow
      }

      await db.from('vnu_theory_knowledge_mappings').upsert(
        { theory_article_id: artRow.id, knowledge_unit_id: kuRow.id },
        { onConflict: 'theory_article_id,knowledge_unit_id' }
      )

      const primarySource = Object.values(sourceByTitle)[0]
      if (primarySource) {
        await db.from('vnu_knowledge_source_mappings').upsert(
          {
            knowledge_unit_id: kuRow.id,
            source_id: primarySource.id,
            page_or_section: ch.source,
            note: items?.[0]?.[1] || '',
          },
          { onConflict: 'knowledge_unit_id,source_id,page_or_section' }
        )
      }
    }

    // Refresh editorial highlights & legal references idempotently for this article
    await db.from('vnu_editorial_highlights').delete().eq('theory_article_id', artRow.id)
    if (editorialItems.length > 0) {
      await db.from('vnu_editorial_highlights').insert(
        editorialItems.map((h, idx) => ({
          theory_article_id: artRow.id,
          knowledge_unit_id: h.secId && kuBySectionId[h.secId] ? kuBySectionId[h.secId].id : null,
          highlight_type: h.highlight_type,
          excerpt: h.excerpt,
          reason: h.reason,
          evidence_label: h.evidence_label,
          sort_order: idx,
        }))
      )
    }

    await db.from('vnu_legal_references').delete().eq('theory_article_id', artRow.id)
    const refRows = [...articleCitedKeys]
      .map((ck) => legalArticleByCiteKey[ck])
      .filter(Boolean)
      .map((la) => ({
        legal_article_id: la.id,
        theory_article_id: artRow.id,
        citation_label: la.article_number,
      }))
    if (refRows.length > 0) {
      await db.from('vnu_legal_references').insert(refRows)
    }
  }

  // Upsert Learning Objectives from `D.lessons` checklists (replace cleanly per subject)
  await db.from('vnu_learning_objectives').delete().eq('subject_id', subjectId)
  const objectiveRows = []
  for (const [weekIdx, lessonTitle, , , checks] of D.lessons) {
    const mappedLessonNum = weekIdx <= 2 ? 1 : weekIdx <= 5 ? 2 : 3
    const unitRow = unitByLessonNum[mappedLessonNum]
    if (!unitRow || !Array.isArray(checks)) continue
    checks.forEach((chk, i) => {
      objectiveRows.push({
        subject_id: subjectId,
        unit_id: unitRow.id,
        title: `[Tuần ${weekIdx} · ${lessonTitle}] ${chk}`,
        sort_order: weekIdx * 10 + i,
      })
    })
  }
  if (objectiveRows.length > 0) {
    await db.from('vnu_learning_objectives').insert(objectiveRows)
  }
  console.log('5. Theory, Knowledge Units (34), Editorial Highlights & Objectives migrated.')

  // 7. Upsert All 231 Questions + Options + Knowledge Mappings (preserve original option order!)
  const { data: existingQuestions } = await db
    .from('vnu_questions')
    .select('id, legacy_id')
    .eq('subject_id', subjectId)
    .is('deleted_at', null)

  const existingByLegacyId = {}
  for (const eq of existingQuestions || []) {
    if (eq.legacy_id) existingByLegacyId[eq.legacy_id] = eq.id
  }

  const questionIdByLegacyId = {}
  let insertedQ = 0
  let updatedQ = 0

  for (const q of allLegacyQuestions) {
    const topicMeta = D.topics[q.topic] || [1, 1, 'Kiến thức chung']
    const lessonNum = topicMeta[1]
    const topicTitle = topicMeta[2]
    const unitRow = unitByLessonNum[lessonNum] || unitByLessonNum[1]
    const artRow = theoryArticleByLesson[lessonNum] || null
    const kuRow = kuByTopicCode[q.topic] || null

    const diff = q.level === 1 ? 'easy' : q.level === 3 ? 'hard' : 'medium'
    const cog = q.level === 1 ? 'remember' : q.level === 3 ? 'apply' : 'understand'
    const correctKey = String.fromCharCode(65 + Number(q.a || 0))
    const tags = [topicTitle, `Bài ${lessonNum}`]
    if (q.source) tags.push(q.source)

    const optPayloads = (q.options || []).map((optText, idx) => ({
      option_key: String.fromCharCode(65 + idx),
      content_md: decorateWithLegalLinks(String(optText || '')),
      is_correct: idx === Number(q.a),
      sort_order: idx,
    }))

    const qData = {
      subject_id: subjectId,
      unit_id: unitRow.id,
      theory_article_id: artRow ? artRow.id : null,
      legacy_id: q.id,
      question_type: 'single_choice',
      stem_md: decorateWithLegalLinks(String(q.q || '')),
      correct_answer_json: correctKey,
      explanation_md: decorateWithLegalLinks(String(q.why || '')),
      distractor_notes_md: q.source ? `Nguồn câu hỏi: ${q.source}${q.page ? ` (PDF tr. ${q.page})` : ''}` : '',
      difficulty: diff,
      cognitive_level: cog,
      tags,
      content_hash: computeQuestionHash(q.q, optPayloads),
      status: 'published',
      deleted_at: null,
      updated_at: new Date().toISOString(),
    }

    let qId = existingByLegacyId[q.id]
    if (qId) {
      const { error: uErr } = await db.from('vnu_questions').update(qData).eq('id', qId)
      if (uErr) throw uErr
      updatedQ++
    } else {
      const { data: insRow, error: iErr } = await db
        .from('vnu_questions')
        .insert(qData)
        .select('id')
        .single()
      if (iErr) throw iErr
      qId = insRow.id
      insertedQ++
    }
    questionIdByLegacyId[q.id] = qId

    // Sync options preserving exact original order
    await db.from('vnu_question_options').delete().eq('question_id', qId)
    if (optPayloads.length > 0) {
      const { error: oErr } = await db
        .from('vnu_question_options')
        .insert(optPayloads.map((o) => ({ ...o, question_id: qId })))
      if (oErr) throw oErr
    }

    if (kuRow) {
      await db.from('vnu_question_knowledge_mappings').upsert(
        {
          question_id: qId,
          knowledge_unit_id: kuRow.id,
          cognitive_level: cog,
        },
        { onConflict: 'question_id,knowledge_unit_id' }
      )
    }

    // Link legal articles mentioned in question/explanation
    const qCites = findMatchingCiteKeys(`${q.q} ${q.why || ''}`)
    if (qCites.length > 0) {
      await db.from('vnu_legal_references').delete().eq('question_id', qId)
      const qRefRows = qCites
        .map((ck) => legalArticleByCiteKey[ck])
        .filter(Boolean)
        .map((la) => ({
          legal_article_id: la.id,
          question_id: qId,
          knowledge_unit_id: kuRow ? kuRow.id : null,
          citation_label: la.article_number,
        }))
      if (qRefRows.length > 0) await db.from('vnu_legal_references').insert(qRefRows)
    }
  }
  console.log(`6. Questions migrated: ${insertedQ} inserted, ${updatedQ} updated (Total: ${allLegacyQuestions.length}).`)

  // 8. Create 6 Exercise Sets (5 PDF Decks + 1 Additional Practice Set) referencing existing questions (zero duplication)
  for (let dIdx = 1; dIdx <= D.deckNames.length; dIdx++) {
    const deckTitle = `Đề ${dIdx}: ${D.deckNames[dIdx - 1]}`
    const { data: setRow, error: setErr } = await db
      .from('vnu_exercise_sets')
      .upsert(
        {
          subject_id: subjectId,
          slug: `pdf-de-${dIdx}`,
          title: deckTitle,
          description: 'Bộ câu hỏi trích xuất nguyên bản từ Tài liệu ôn tập PLĐC (PDF Bài 1–4).',
          status: 'published',
          sort_order: dIdx,
          deleted_at: null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'subject_id,slug' }
      )
      .select()
      .single()
    if (setErr) throw setErr

    const deckQs = D.questions.filter((q) => q.d === dIdx)
    await db.from('vnu_exercise_set_items').delete().eq('set_id', setRow.id)
    await db.from('vnu_exercise_set_items').insert(
      deckQs.map((q, idx) => ({
        set_id: setRow.id,
        question_id: questionIdByLegacyId[q.id],
        sort_order: idx,
      }))
    )
  }

  const { data: addSet } = await db
    .from('vnu_exercise_sets')
    .upsert(
      {
        subject_id: subjectId,
        slug: 'bo-sung-bai-1-5',
        title: 'Bộ câu hỏi tự luyện mở rộng (Bài 1–5)',
        description: '81 câu hỏi tự luyện bổ sung phủ thêm các chủ đề Bài 1–5 (gồm trọn vẹn Bài 5).',
        status: 'published',
        sort_order: 6,
        deleted_at: null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'subject_id,slug' }
    )
    .select()
    .single()
  if (addSet) {
    await db.from('vnu_exercise_set_items').delete().eq('set_id', addSet.id)
    await db.from('vnu_exercise_set_items').insert(
      D.additionalQuestions.map((q, idx) => ({
        set_id: addSet.id,
        question_id: questionIdByLegacyId[q.id],
        sort_order: idx,
      }))
    )
  }
  console.log('7. Exercise sets (6) & set items migrated.')

  // 9. Import 5 PDF Reference Exams into SenExam's existing `exams` table + link via `vnu_tests`
  const { data: adminProfile } = await db
    .from('profiles')
    .select('id')
    .eq('role', 'admin')
    .limit(1)
    .maybeSingle()

  for (let dIdx = 1; dIdx <= D.deckNames.length; dIdx++) {
    const deckTitle = `PLĐC · Đề tham khảo ${dIdx}: ${D.deckNames[dIdx - 1]}`
    const examCode = `PLDC-PDF-DE-${dIdx}`
    const deckQs = D.questions.filter((q) => q.d === dIdx)

    const formattedQuestions = deckQs.map((q, idx) => ({
      id: q.id,
      number: idx + 1,
      type: 'single_choice',
      text: q.q,
      options: (q.options || []).map((optText, oIdx) => `${String.fromCharCode(65 + oIdx)}. ${optText}`),
      correctAnswer: String.fromCharCode(65 + Number(q.a || 0)),
      explanation: q.why || '',
      points: 1,
    }))

    let { data: examRow } = await db
      .from('exams')
      .select('id')
      .eq('exam_code', examCode)
      .maybeSingle()

    const examPayload = {
      title: deckTitle,
      exam_type: 'UNIVERSITY',
      format: 'university',
      exam_code: examCode,
      duration: 45,
      total_questions: formattedQuestions.length,
      allow_review: true,
      max_attempts: 99,
      grading_method: 'standard',
      is_hidden: false,
      creation_mode: 'migration_pldc',
      tags: ['portal uet', 'pldc', 'đề tham khảo'],
      subjects: ['Pháp luật đại cương'],
      exam_structure: [
        {
          title: 'Phần trắc nghiệm khách quan (30 câu)',
          questions: formattedQuestions,
        },
      ],
      ...(adminProfile?.id ? { created_by: adminProfile.id } : {}),
    }

    if (examRow) {
      const { error: exUpdErr } = await db.from('exams').update(examPayload).eq('id', examRow.id)
      if (exUpdErr) throw exUpdErr
    } else {
      const { data: createdExam, error: exInsErr } = await db
        .from('exams')
        .insert(examPayload)
        .select('id')
        .single()
      if (exInsErr) throw exInsErr
      examRow = createdExam
    }

    // Upsert corresponding catalog row in `vnu_tests`
    const { data: existingTest } = await db
      .from('vnu_tests')
      .select('id')
      .eq('subject_id', subjectId)
      .eq('exam_id', examRow.id)
      .maybeSingle()

    const testPayload = {
      subject_id: subjectId,
      title: `Đề ${dIdx}: ${D.deckNames[dIdx - 1]}`,
      test_type: 'reference',
      question_count: formattedQuestions.length,
      duration_minutes: 45,
      source_label: `Tài liệu ôn tập PLĐC (PDF · Bài 1–4)`,
      description: `Đề tham khảo gồm ${formattedQuestions.length} câu hỏi trong 45 phút (làm trực tiếp trên phòng thi mô phỏng ĐHQGHN của SenExam).`,
      exam_id: examRow.id,
      button_label: 'Làm bài',
      status: 'published',
      sort_order: dIdx,
      deleted_at: null,
      updated_at: new Date().toISOString(),
    }

    if (existingTest) {
      await db.from('vnu_tests').update(testPayload).eq('id', existingTest.id)
    } else {
      await db.from('vnu_tests').insert(testPayload)
    }
  }
  console.log('8. Reference exams (5) imported into `exams` and linked in `vnu_tests`.')
  console.log('=== PLĐC MIGRATION FINISHED SUCCESSFULLY ===')
}

main().catch((err) => {
  console.error('Migration failed:', err)
  process.exit(1)
})
