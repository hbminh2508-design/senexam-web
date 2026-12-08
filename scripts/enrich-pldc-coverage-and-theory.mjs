/**
 * Idempotent Remediation & Enrichment Script for PLĐC -> ĐHQGHN Dashboard:
 * 1. Fixes semantic Question <-> Knowledge Unit mapping across all 231 original questions.
 * 2. Upserts curated supplementary questions (`scripts/data/pldc-supplementary-questions.mjs`) with 9-part explanations.
 * 3. Links `vnu_legal_references` cleanly with `knowledge_unit_id`, `theory_article_id`, `question_id`.
 * 4. Enriches `vnu_theory_articles` (Bài 1-5) with clean semantic callout blocks (`Nguồn tham khảo`, `Ví dụ minh họa`, `Lưu ý dễ nhầm`) + clickable `#law:` badges without deleting sources.
 * 5. Populates per-lesson `vnu_learning_objectives` across all 5 published lessons.
 *
 * Usage:
 *   node scripts/enrich-pldc-coverage-and-theory.mjs --dry-run
 *   node scripts/enrich-pldc-coverage-and-theory.mjs
 */

import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import { computeQuestionHash, computeCoverageAlerts } from '../lib/dhqghnUtils.mjs'
import { PLDC_SUPPLEMENTARY_QUESTIONS } from './data/pldc-supplementary-questions.mjs'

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

const EXTRA_LEGAL_DOC_DEFS = [
  {
    code: 'LBVB-2025',
    title: 'Luật Ban hành văn bản quy phạm pháp luật năm 2025 (Luật 64/2025/QH15 & sửa đổi 87/2025/QH15)',
    short_title: 'Luật Ban hành VBQPPL 2025',
    doc_type: 'law',
    issuing_body: 'Quốc hội',
    issue_date: '2025-02-19',
    effective_date: '2025-04-01',
    official_source_url: 'https://vbpl.vn',
    version_label: 'Cập nhật 2025 (đối chiếu bản đính chính Bài 3)',
    effective_status: 'in_force',
    diff_warning:
      'Thay thế hệ thống VBQPPL cũ tại địa phương sang mô hình 2 cấp (cấp tỉnh và cấp xã) và cập nhật thẩm quyền ban hành theo Luật 64/2025/QH15, 87/2025/QH15.',
  },
]

const EXTRA_LEGAL_ARTICLES_SEED = [
  {
    docCode: 'BLDS-2015',
    num: 'Điều 16',
    citeKey: 'BLDS2015-D16',
    title: 'Năng lực pháp luật dân sự của cá nhân',
    note: 'Mọi cá nhân đều có năng lực pháp luật dân sự như nhau; có từ khi sinh ra và chấm dứt khi chết.',
  },
  {
    docCode: 'BLDS-2015',
    num: 'Điều 19',
    citeKey: 'BLDS2015-D19',
    title: 'Năng lực hành vi dân sự của cá nhân',
    note: 'Khả năng của cá nhân bằng hành vi của mình xác lập, thực hiện quyền, nghĩa vụ dân sự.',
  },
  {
    docCode: 'BLDS-2015',
    num: 'Điều 21',
    citeKey: 'BLDS2015-D21',
    title: 'Giao dịch dân sự của người chưa đủ sáu tuổi',
    note: 'Giao dịch dân sự của người chưa đủ 6 tuổi do người đại diện theo pháp luật xác lập, thực hiện.',
  },
  {
    docCode: 'BLHS-2015',
    num: 'Điều 11',
    citeKey: 'BLHS2015-D11',
    title: 'Lỗi vô ý trong Bộ luật Hình sự',
    note: 'Phân biệt vô ý vì quá tự tin (tin hậu quả không xảy ra hoặc ngăn ngừa được) với vô ý do cẩu thả (không thấy trước dù phải thấy trước).',
  },
]

const ALL_KNOWN_CITE_KEYS = [
  ['\\bĐiều 119\\b', 'HP2013-D119', '[Điều 119 Hiến pháp](#law:HP2013-D119)'],
  ['\\bĐiều 114\\b', 'HP2013-D114', '[Điều 114 Hiến pháp](#law:HP2013-D114)'],
  ['\\bĐiều 113\\b', 'HP2013-D113', '[Điều 113 Hiến pháp](#law:HP2013-D113)'],
  ['\\bĐiều 110\\b', 'HP2013-D110', '[Điều 110](#law:HP2013-D110)'],
  ['\\bĐiều 107\\b', 'HP2013-D107', '[Điều 107 Hiến pháp](#law:HP2013-D107)'],
  ['\\bĐiều 103\\b', 'HP2013-D103', '[Điều 103 Hiến pháp](#law:HP2013-D103)'],
  ['\\bĐiều 102\\b', 'HP2013-D102', '[Điều 102 Hiến pháp](#law:HP2013-D102)'],
  ['\\bĐiều 94\\b', 'HP2013-D94', '[Điều 94 Hiến pháp](#law:HP2013-D94)'],
  ['\\bĐiều 86\\b', 'HP2013-D86', '[Điều 86 Hiến pháp](#law:HP2013-D86)'],
  ['\\bĐiều 73\\b', 'HP2013-D73', '[Điều 73 Hiến pháp](#law:HP2013-D73)'],
  ['\\bĐiều 72\\b', 'HP2013-D72', '[Điều 72 Hiến pháp](#law:HP2013-D72)'],
  ['\\bĐiều 69\\b', 'HP2013-D69', '[Điều 69 Hiến pháp](#law:HP2013-D69)'],
  ['\\bĐiều 28\\b', 'HP2013-D28', '[Điều 28 Hiến pháp](#law:HP2013-D28)'],
  ['\\bĐiều 21\\b', 'BLDS2015-D21', '[Điều 21 BLDS 2015](#law:BLDS2015-D21)'],
  ['\\bĐiều 19\\b(?![\\s\\S]{0,20}BLDS)', 'HP2013-D19', '[Điều 19 Hiến pháp](#law:HP2013-D19)'],
  ['\\bĐiều 16\\b(?![\\s\\S]{0,20}BLDS)', 'HP2013-D16', '[Điều 16 Hiến pháp](#law:HP2013-D16)'],
  ['\\bĐiều 14\\b', 'HP2013-D14', '[Điều 14 Hiến pháp](#law:HP2013-D14)'],
  ['\\bĐiều 8\\b', 'HP2013-D8', '[Điều 8 Hiến pháp](#law:HP2013-D8)'],
  ['\\bĐiều 6\\b(?![\\s–-]*BLDS)', 'HP2013-D6', '[Điều 6 Hiến pháp](#law:HP2013-D6)'],
  ['\\bĐiều 5(?=\\s*[–-]\\s*6\\s*BLDS)', 'BLDS2015-D5', '[Điều 5](#law:BLDS2015-D5)'],
  ['\\bĐiều 4\\b', 'HP2013-D4', '[Điều 4 Hiến pháp](#law:HP2013-D4)'],
  ['\\bĐiều 3\\b', 'HP2013-D3', '[Điều 3 Hiến pháp](#law:HP2013-D3)'],
  ['\\bĐiều 2\\b', 'HP2013-D2', '[Điều 2 Hiến pháp](#law:HP2013-D2)'],
  ['\\bĐiều 10(?=[–-]11)', 'BLHS2015-D10', '[Điều 10](#law:BLHS2015-D10)'],
]

function decorateWithLegalLinks(text) {
  let out = String(text || '')
  if (out.includes('#law:')) return out
  for (const [pattern, , rep] of ALL_KNOWN_CITE_KEYS) {
    out = out.replace(new RegExp(pattern, 'g'), rep)
  }
  return out
}

function extractCitedKeys(text) {
  const keys = []
  const matches = String(text || '').matchAll(/#law:([A-Za-z0-9_-]+)/g)
  for (const m of matches) keys.push(m[1])
  for (const [pattern, key] of ALL_KNOWN_CITE_KEYS) {
    if (new RegExp(pattern, 'i').test(text || '')) keys.push(key)
  }
  return [...new Set(keys)]
}

/**
 * Ánh xạ chính xác từng câu hỏi gốc vào đơn vị kiến thức tương ứng theo topic + ngữ nghĩa nội dung.
 */
export function classifyOriginalQuestionKuSlug(q) {
  const txt = `${q.q || ''} ${(q.options || []).join(' ')} ${q.why || ''}`.toLowerCase()
  const topic = q.topic

  if (topic === 'A') {
    if (/giai cấp|xã hội|thiên tai|hai mặt|công cộng|thống trị|an sinh/.test(txt)) return 'bai-1-nature'
    if (/dấu hiệu|thuế|lãnh thổ|chủ quyền|quyền lực công|tổ chức xã hội|hội nghề|câu lạc bộ|hội phí/.test(txt)) {
      return 'bai-1-signs'
    }
    return 'bai-1-state'
  }
  if (topic === 'B') {
    if (/phương hướng|hoàn thiện|tổ chức quyền lực có phân công/.test(txt)) return 'bai-1-direction'
    if (/quyền con người|quyền công dân|điều 14|điều 16|điều 28|điều 3\b|quốc tịch|hạn chế quyền|mọi người/.test(txt)) {
      return 'bai-1-rights'
    }
    if (/điều 2\b|điều 4\b|điều 6\b|điều 8\b|dân chủ trực tiếp|dân chủ đại diện|trưng cầu|kiểm soát quyền lực|phân công, phối hợp/.test(txt)) {
      return 'bai-1-people-power'
    }
    return 'bai-1-rule-of-law'
  }
  if (topic === 'C') {
    if (/hđnd|ubnd|hội đồng nhân dân|ủy ban nhân dân|địa phương|cấp tỉnh|cấp xã|điều 110|điều 113|điều 114/.test(txt)) {
      return 'bai-2-local'
    }
    if (/quốc hội|chủ tịch nước|chính phủ|tòa án|viện kiểm sát|điều 69|điều 72|điều 73|điều 86|điều 94|điều 102|điều 103|điều 107|nguyên thủ|xét xử|công tố|hành pháp|lập pháp/.test(txt)) {
      return 'bai-2-central'
    }
    return 'bai-2-apparatus'
  }
  if (topic === 'D') {
    if (/chồng chéo|tầng trung gian|kinh tế thị trường|cạnh tranh|hạ tầng|dịch vụ công|bài đọc/.test(txt)) {
      return 'bai-2-administration'
    }
    if (/hình thức thực hiện|phương pháp|thuyết phục|cưỡng chế|giáo dục|khuyến khích|tiêu chí/.test(txt)) {
      return 'bai-2-methods'
    }
    return 'bai-2-functions'
  }
  if (topic === 'E') {
    if (/đơn nhất|liên bang|liên minh|lãnh thổ|đức|hoa kỳ|ấn độ|việt nam/.test(txt)) return 'bai-2-territory'
    if (/quân chủ|cộng hòa|đại nghị|tổng thống|lập hiến|hỗn hợp|tín nhiệm|kế vị/.test(txt)) return 'bai-2-regime'
    return 'bai-2-form'
  }
  if (topic === 'F') {
    if (/quy phạm|chế định|ngành luật|nhỏ nhất|cấu trúc|điều luật|khoản/.test(txt) && !/tính quy phạm phổ biến/.test(txt)) {
      return 'bai-3-legal-system'
    }
    return 'bai-3-legal-nature'
  }
  if (topic === 'G') {
    if (/điều 5|điều 6|tương tự|lẽ công bằng|thứ tự xem xét|thiếu quy định/.test(txt)) return 'bai-3-civil-fallback'
    if (/thẩm quyền|ban hành|thứ bậc|hiệu lực cao hơn|nghị định|thông tư|pháp lệnh|quyết định|luật 64|luật 87|đính chính/.test(txt)) {
      return 'bai-3-authority'
    }
    return 'bai-3-sources-of-law'
  }
  if (topic === 'H') return 'bai-3-value'
  if (topic === 'I') {
    if (/tuân thủ|chấp hành|thi hành|sử dụng|áp dụng pháp luật|hình thức thực hiện|nộp đơn|cấp phép/.test(txt)) {
      return 'bai-4-implementation'
    }
    if (/năng lực pháp luật|năng lực hành vi|đại diện|độ tuổi|chưa đủ|tự thực hiện/.test(txt)) {
      return 'bai-4-capacity'
    }
    if (/quan hệ pháp luật|chủ thể|khách thể|nội dung|sự kiện pháp lý|phát sinh|chấm dứt|thay đổi/.test(txt)) {
      return 'bai-4-relation'
    }
    return 'bai-4-norm'
  }
  if (topic === 'J') {
    if (/tác động qua lại|xây dựng|giao thông|ngược lại|phổ biến/.test(txt)) return 'bai-5-feedback'
    return 'bai-5-awareness'
  }
  if (topic === 'K') return 'bai-5-culture'
  if (topic === 'L') {
    if (/cố ý|vô ý|trực tiếp|gián tiếp|quá tự tin|cẩu thả|để mặc|điều 10|điều 11/.test(txt)) return 'bai-5-fault'
    if (/hình sự|hành chính|dân sự|kỷ luật|tội phạm|hợp đồng|bồi thường/.test(txt)) return 'bai-5-classes'
    if (/cấu thành|khách thể|chủ thể|mặt khách quan|mặt chủ quan|động cơ|mục đích|bốn yếu tố/.test(txt)) {
      return 'bai-5-elements'
    }
    return 'bai-5-violation'
  }
  if (topic === 'M') return 'bai-5-liability'
  return 'bai-1-state'
}

/**
 * Bổ sung khung cấu trúc dễ học (Ví dụ minh họa, Lưu ý dễ nhầm) cho từng mục lý thuyết để đọc và vận dụng dễ dàng.
 */
const SECTION_PEDAGOGY_ADDONS = {
  state: {
    example: 'Hội sinh viên khoa hoặc hiệp hội nghề nghiệp chỉ quản lý hội viên tự nguyện; chỉ Nhà nước mới đặt ra pháp luật áp dụng với toàn bộ dân cư sống trên lãnh thổ.',
    trap: 'Đừng nhầm một tổ chức có quy mô lớn toàn quốc hay có thu lệ phí với Nhà nước nếu thiếu quyền lực công cộng và chủ quyền.',
  },
  signs: {
    example: 'Người dân nộp thuế GTGT/TNCN bắt buộc theo Luật Thuế là biểu hiện trực tiếp của quyền đặt và thu thuế của Nhà nước.',
    trap: 'Khi đề hỏi "dấu hiệu riêng có", ưu tiên quyền lực công + đặt và thu thuế bắt buộc thay vì các đặc điểm quản trị thông thường.',
  },
  nature: {
    example: 'Nhà nước tổ chức cứu trợ bão lũ, phát triển mạng lưới y tế cộng đồng là tính xã hội; đồng thời mọi quy định vẫn phản ánh lợi ích và đường lối giai cấp cầm quyền.',
    trap: 'Tránh nhận định tuyệt đối "Nhà nước hiện đại chỉ còn tính xã hội": mọi nhà nước luôn thống nhất cả hai mặt bản chất.',
  },
  rights: {
    example: '[Điều 16 Hiến pháp](#law:HP2013-D16) ghi nhận "mọi người" bình đẳng trước pháp luật (bao gồm cả người nước ngoài), còn [Điều 28 Hiến pháp](#law:HP2013-D28) gắn quyền tham gia quản lý nhà nước với "công dân".',
    trap: 'Theo khoản 2 [Điều 14 Hiến pháp](#law:HP2013-D14), hạn chế quyền phải thỏa mãn ĐỒNG THỜI 2 điều kiện: do LUẬT quy định + vì lý do cần thiết hiến định.',
  },
  apparatus: {
    example: 'Quốc hội, Chính phủ, TAND là cơ quan thuộc bộ máy nhà nước; còn Đảng Cộng sản Việt Nam, MTTQ, Hội Phụ nữ, Đoàn Thanh niên thuộc hệ thống chính trị nhưng không phải cơ quan công quyền.',
    trap: 'Không đánh đồng "hệ thống chính trị" (rộng) với "bộ máy nhà nước" (hẹp, chỉ gồm cơ quan nhà nước).',
  },
  form: {
    example: 'Pháp có chính thể Cộng hòa hỗn hợp và cấu trúc Nhà nước đơn nhất; Việt Nam có chính thể Cộng hòa XHCN và cấu trúc Nhà nước đơn nhất.',
    trap: 'Đọc đúng tiêu chí câu hỏi: hỏi "cấu trúc" -> Đơn nhất/Liên bang; hỏi "chính thể" -> Quân chủ/Cộng hòa.',
  },
  'legal-nature': {
    example: 'Quyết định xử phạt riêng một công ty A chỉ là văn bản cá biệt (áp dụng 1 lần), còn Luật Doanh nghiệp áp dụng lặp lại nhiều lần cho mọi doanh nghiệp thuộc diện.',
    trap: 'Văn bản do cơ quan có thẩm quyền ký nhưng chỉ giải quyết 1 đối tượng/1 vụ việc cụ thể thì KHÔNG mang tính quy phạm phổ biến.',
  },
  authority: {
    example: 'Theo Luật Ban hành VBQPPL 2025 (64/2025/QH15 & 87/2025/QH15), chính quyền địa phương ban hành VBQPPL ở 2 cấp gồm cấp tỉnh và cấp xã.',
    trap: 'Khi luật và nghị định quy định khác nhau về cùng một vấn đề, áp dụng văn bản có hiệu lực pháp lý cao hơn (Luật thắng Nghị định).',
  },
  'civil-fallback': {
    example: 'Trình tự theo [Điều 5](#law:BLDS2015-D5)–Điều 6 BLDS 2015: Thỏa thuận -> Quy định pháp luật -> Tập quán -> Tương tự pháp luật -> Nguyên tắc cơ bản, án lệ, lẽ công bằng.',
    trap: 'Áp dụng tương tự pháp luật chỉ thực hiện SAU khi đã kiểm tra không có thỏa thuận, không có luật trực tiếp và không có tập quán.',
  },
  capacity: {
    example: 'Em bé 4 tuổi có quyền đứng tên nhận thừa kế tài sản ([Điều 16 BLDS 2015](#law:BLDS2015-D16)), nhưng việc ký hợp đồng cho thuê tài sản phải do người đại diện thực hiện ([Điều 21 BLDS 2015](#law:BLDS2015-D21)).',
    trap: 'Có quyền sở hữu (năng lực pháp luật) KHÔNG đồng nghĩa tự mình xác lập giao dịch (năng lực hành vi).',
  },
  implementation: {
    example: 'Cùng bộ hồ sơ xin cấp giấy chứng nhận: Công dân nộp đơn là Sử dụng pháp luật; Cơ quan có thẩm quyền ra quyết định cấp phép là Áp dụng pháp luật.',
    trap: 'Xác định theo CHỦ THỂ và HÀNH VI: Tuân thủ (không làm điều cấm) vs Chấp hành (tích cực làm điều bắt buộc) vs Sử dụng (dùng quyền) vs Áp dụng (công quyền giải quyết).',
  },
  violation: {
    example: 'Suy nghĩ trong đầu muốn gian lận nhưng dừng lại, chưa làm gì ra bên ngoài thì chưa có hành vi xác định -> chưa cấu thành vi phạm pháp luật.',
    trap: 'Phải kiểm tra đủ cả 4 dấu hiệu: Hành vi xác định + Trái pháp luật + Có lỗi + Chủ thể có năng lực TNPL.',
  },
  fault: {
    example: 'Cố ý gián tiếp (thấy trước nguy cơ và ĐỂ MẶC xảy ra) vs Vô ý quá tự tin (thấy trước nguy cơ nhưng TIN RẰNG mình ngăn được); đối chiếu [Điều 10](#law:BLHS2015-D10)–Điều 11 BLHS.',
    trap: 'Gạch chân động từ chỉ thái độ: "mong muốn" (cố ý trực tiếp), "để mặc" (cố ý gián tiếp), "tin ngăn được" (quá tự tin), "không thấy nhưng phải thấy" (cẩu thả).',
  },
  liability: {
    example: 'Bị CSGT xử phạt tiền vi phạm hành chính do vượt đèn đỏ gây va chạm KHÔNG loại trừ nghĩa vụ bồi thường dân sự thiệt hại tài sản cho người bị hại.',
    trap: 'Phân biệt Chế tài (quy định sẵn trên văn bản quy phạm) với Trách nhiệm pháp lý (truy cứu thực tế vào vụ việc cụ thể).',
  },
}

export function balanceSupplementaryQuestionOptions(rawList) {
  return rawList.map((sq, idx) => {
    const opts = [...sq.options]
    const targetIdx = idx % 4
    const curIdx = Number(sq.correctIndex || 0)
    if (curIdx !== targetIdx) {
      const tmp = opts[targetIdx]
      opts[targetIdx] = opts[curIdx]
      opts[curIdx] = tmp
    }
    return { ...sq, options: opts, correctIndex: targetIdx }
  })
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error('Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong .env.local')
  }
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

  console.log(`=== ENRICH & REMEDIATE PLĐC COVERAGE (${IS_DRY_RUN ? 'DRY-RUN' : 'LIVE'}) ===`)

  // 1. Load source PLĐC dataset (from local scratch if available, else Supabase Storage)
  const localScratch = 'C:/Users/hoang/.gemini/antigravity/brain/0cfcb41a-70d5-4b7b-9967-f8a7f0ed101e/scratch/pldc_index.html'
  let html = ''
  if (fs.existsSync(localScratch)) {
    html = fs.readFileSync(localScratch, 'utf8')
  } else {
    const { data: blob, error } = await db.storage.from('pldc-private').download('index.html')
    if (error || !blob) throw new Error(`Không tải được pldc-private/index.html: ${error?.message}`)
    html = await blob.text()
  }
  const lines = html.split('\n')
  const dataNames = ['pdf', 'lms', 'topics', 'lessons', 'summaries', 'questions', 'theoryChapters', 'additionalQuestions']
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
  const allOrigQuestions = [...D.questions, ...D.additionalQuestions]

  const balancedSupp = balanceSupplementaryQuestionOptions(PLDC_SUPPLEMENTARY_QUESTIONS)

  // Check dry-run quality invariants on supplementary bank
  const ansDist = { 0: 0, 1: 0, 2: 0, 3: 0 }
  const seenSupStems = new Set()
  for (const sq of balancedSupp) {
    ansDist[sq.correctIndex] = (ansDist[sq.correctIndex] || 0) + 1
    if (seenSupStems.has(sq.stem_md)) throw new Error(`Trùng câu hỏi bổ sung: ${sq.legacy_id}`)
    seenSupStems.add(sq.stem_md)
  }
  console.log('Supplementary bank:', balancedSupp.length, 'questions | A/B/C/D balance:', ansDist)

  const { data: subject } = await db.from('vnu_subjects').select('*').eq('slug', 'pldc').single()
  const subjectId = subject.id

  const [
    { data: units },
    { data: kus },
    { data: arts },
    { data: existingQs },
    { data: tkm },
    { data: smaps },
  ] = await Promise.all([
    db.from('vnu_units').select('*').eq('subject_id', subjectId).order('sort_order'),
    db.from('vnu_knowledge_units').select('*').eq('subject_id', subjectId).order('sort_order'),
    db.from('vnu_theory_articles').select('*').eq('subject_id', subjectId).order('sort_order'),
    db.from('vnu_questions').select('id,legacy_id,stem_md,cognitive_level').eq('subject_id', subjectId),
    db.from('vnu_theory_knowledge_mappings').select('*'),
    db.from('vnu_knowledge_source_mappings').select('*'),
  ])

  const unitBySort = Object.fromEntries((units || []).map((u) => [u.sort_order, u]))
  const kuBySlug = Object.fromEntries((kus || []).map((k) => [k.slug, k]))
  const artBySlug = Object.fromEntries((arts || []).map((a) => [a.slug, a]))

  if (IS_DRY_RUN) {
    // Simulate combined coverage after semantic remapping + supplementary questions
    const qMappingsSim = []
    for (const q of allOrigQuestions) {
      const targetSlug = classifyOriginalQuestionKuSlug(q)
      const ku = kuBySlug[targetSlug]
      if (ku) {
        qMappingsSim.push({
          knowledge_unit_id: ku.id,
          cognitive_level: q.level === 1 ? 'remember' : q.level === 3 ? 'apply' : 'understand',
        })
      }
    }
    for (const sq of balancedSupp) {
      const ku = kuBySlug[sq.kuSlug]
      if (!ku) throw new Error(`Không tìm thấy KU slug: ${sq.kuSlug}`)
      qMappingsSim.push({ knowledge_unit_id: ku.id, cognitive_level: sq.cognitive_level })
    }
    const simAlerts = computeCoverageAlerts(kus || [], tkm || [], qMappingsSim, [], smaps || [])
    console.log('Dry-run post-remediation strict alerts:', simAlerts.length)
    for (const a of simAlerts) console.log('  ALERT:', a.title, a.issues)
    const cgAlerts = []
    for (const ku of kus || []) {
      const list = qMappingsSim.filter((m) => m.knowledge_unit_id === ku.id)
      const r = list.filter((x) => x.cognitive_level === 'remember').length
      const u = list.filter((x) => x.cognitive_level === 'understand').length
      const a = list.filter((x) => x.cognitive_level === 'apply').length
      if (r < 2 || u < 2 || a < 2) {
        cgAlerts.push({ slug: ku.slug, r, u, a })
      }
    }
    console.log('Dry-run cognitive depth (<2 R/U/A) remaining KUs:', cgAlerts.length, cgAlerts)
    return
  }

  // 2. LIVE: Upsert extra legal documents, versions & articles (keep full_text='', needs_verification)
  for (const d of EXTRA_LEGAL_DOC_DEFS) {
    const { data: docRow } = await db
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
        },
        { onConflict: 'code' }
      )
      .select()
      .single()

    await db.from('vnu_legal_document_versions').upsert(
      {
        document_id: docRow.id,
        version_label: d.version_label,
        is_course_version: true,
        is_current_law: true,
        effective_status: d.effective_status,
        diff_warning: d.diff_warning,
        effective_date: d.effective_date,
      },
      { onConflict: 'document_id,version_label' }
    )
  }

  const { data: allDocs } = await db.from('vnu_legal_documents').select('id,code,official_source_url')
  const { data: allVers } = await db.from('vnu_legal_document_versions').select('id,document_id')
  const docByCode = Object.fromEntries((allDocs || []).map((d) => [d.code, d]))
  const verByDocId = Object.fromEntries((allVers || []).map((v) => [v.document_id, v]))

  for (const ea of EXTRA_LEGAL_ARTICLES_SEED) {
    const doc = docByCode[ea.docCode]
    if (!doc) continue
    await db.from('vnu_legal_articles').upsert(
      {
        document_id: doc.id,
        version_id: verByDocId[doc.id]?.id || null,
        cite_key: ea.citeKey,
        article_number: ea.num,
        article_title: ea.title,
        full_text: '',
        study_explanation: ea.note,
        verification_status: 'needs_verification',
        official_url: doc.official_source_url,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'cite_key' }
    )
  }

  const { data: legalArticlesAll } = await db.from('vnu_legal_articles').select('*')
  const legalByCiteKey = Object.fromEntries((legalArticlesAll || []).map((a) => [a.cite_key, a]))
  console.log('1. Legal docs & articles ready:', Object.keys(legalByCiteKey).length)

  // 3. LIVE: Enrich Bài 1-5 theory markdown + semantic blockquote labels + concise editorial highlights + KU-level legal refs
  const summariesByLesson = { 1: [], 2: [], 3: [], 4: [], 5: [] }
  for (const row of D.summaries) {
    const [topicCode, concept, core, signs, contrast, hint] = row
    const lessonNum = D.topics[topicCode]?.[1] || 1
    summariesByLesson[lessonNum]?.push({ topicCode, concept, core, signs, contrast, hint })
  }

  const allLegalRefsToInsert = []

  for (const ch of D.theoryChapters) {
    const artRow = artBySlug[`bai-${ch.lesson}`]
    if (!artRow) continue
    const mdParts = []
    mdParts.push(`> **Nguồn tham khảo (Phạm vi bài học):** ${ch.weeks} • ${ch.source}`)

    const editorialItems = []
    const articleCitedKeys = new Set()

    for (const [secId, secTitle, items] of ch.sections) {
      mdParts.push(`## ${secTitle}`)
      const kuRow = kuBySlug[`bai-${ch.lesson}-${secId}`]
      const secCitedKeys = new Set()

      for (let pIdx = 0; pIdx < items.length; pIdx++) {
        const [bodyText, noteText, noteKind] = items[pIdx]
        const linkedText = decorateWithLegalLinks(bodyText)
        extractCitedKeys(linkedText).forEach((k) => {
          secCitedKeys.add(k)
          articleCitedKeys.add(k)
        })
        mdParts.push(linkedText)

        if (noteText) {
          const kindLabel =
            noteKind === 'official' ? 'LMS / ĐHQGHN' : noteKind === 'practice' ? 'Đề luyện tập' : 'PDF ôn tập'
          mdParts.push(`> **Nguồn tham khảo (${kindLabel}):** ${noteText}`)
        }

        // Concise editorial highlights (only key first sentence, <= 180 chars)
        if (pIdx === 0) {
          const firstSentence = bodyText.split(/(?<=\.)\s+/)[0] || bodyText
          editorialItems.push({
            kuId: kuRow?.id || null,
            highlight_type: 'focus',
            excerpt: firstSentence.slice(0, 190),
            reason: `Trọng tâm nhận diện mục "${secTitle}"`,
            evidence_label: noteText || ch.source,
          })
        }
      }

      const addon = SECTION_PEDAGOGY_ADDONS[secId]
      if (addon?.example) {
        const exText = decorateWithLegalLinks(addon.example)
        extractCitedKeys(exText).forEach((k) => {
          secCitedKeys.add(k)
          articleCitedKeys.add(k)
        })
        mdParts.push(`> **Ví dụ minh họa:** ${exText}`)
      }
      if (addon?.trap) {
        const trText = decorateWithLegalLinks(addon.trap)
        extractCitedKeys(trText).forEach((k) => {
          secCitedKeys.add(k)
          articleCitedKeys.add(k)
        })
        mdParts.push(`> **Lưu ý dễ nhầm:** ${trText}`)
        editorialItems.push({
          kuId: kuRow?.id || null,
          highlight_type: 'trap',
          excerpt: addon.trap.replace(/\[([^\]]+)\]\(#law:[^)]+\)/g, '$1'),
          reason: `Điểm dễ nhầm / điều kiện ngoại lệ trong "${secTitle}"`,
          evidence_label: ch.source,
        })
      }

      for (const ck of secCitedKeys) {
        const la = legalByCiteKey[ck]
        if (la) {
          allLegalRefsToInsert.push({
            legal_article_id: la.id,
            theory_article_id: artRow.id,
            knowledge_unit_id: kuRow?.id || null,
            citation_label: la.article_number,
          })
        }
      }
    }

    const lessonSummaries = summariesByLesson[ch.lesson] || []
    if (lessonSummaries.length > 0) {
      mdParts.push('## Bảng tổng hợp & phân biệt khái niệm trọng tâm')
      mdParts.push('| Khái niệm | Nội dung cốt lõi | Dấu hiệu nhận biết | Điểm phân biệt / So sánh | Mẹo ghi nhớ |')
      mdParts.push('| --- | --- | --- | --- | --- |')
      for (const sm of lessonSummaries) {
        const esc = (v) => String(v || '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
        mdParts.push(`| ${esc(sm.concept)} | ${esc(sm.core)} | ${esc(sm.signs)} | ${esc(sm.contrast)} | ${esc(sm.hint)} |`)
      }
    }

    for (const ck of articleCitedKeys) {
      const la = legalByCiteKey[ck]
      if (la) {
        editorialItems.push({
          kuId: null,
          highlight_type: 'legal',
          excerpt: `${la.article_number} (${la.article_title}): ${la.study_explanation}`,
          reason: 'Căn cứ pháp luật cần đối chiếu khi làm bài',
          evidence_label: la.cite_key,
        })
      }
    }

    await db
      .from('vnu_theory_articles')
      .update({
        content_md: mdParts.join('\n\n'),
        editorial_highlights: editorialItems.slice(0, 14).map((x) => x.excerpt),
        updated_at: new Date().toISOString(),
      })
      .eq('id', artRow.id)

    await db.from('vnu_editorial_highlights').delete().eq('theory_article_id', artRow.id)
    if (editorialItems.length > 0) {
      await db.from('vnu_editorial_highlights').insert(
        editorialItems.map((h, idx) => ({
          theory_article_id: artRow.id,
          knowledge_unit_id: h.kuId,
          highlight_type: h.highlight_type,
          excerpt: h.excerpt,
          reason: h.reason,
          evidence_label: h.evidence_label,
          sort_order: idx,
        }))
      )
    }
  }
  console.log('2. Theory articles (1-5) & concise 3-color editorial highlights updated.')

  // 4. LIVE: Semantic re-mapping of all 231 original questions + adding 9-part metadata
  const existingByLegacyId = Object.fromEntries((existingQs || []).filter((q) => q.legacy_id).map((q) => [q.legacy_id, q]))
  const qIdsToClearMapping = []
  const origMappingRows = []

  for (const q of allOrigQuestions) {
    const existingRow = existingByLegacyId[q.id]
    if (!existingRow) continue
    const targetKuSlug = classifyOriginalQuestionKuSlug(q)
    const kuRow = kuBySlug[targetKuSlug]
    const cog = q.level === 1 ? 'remember' : q.level === 3 ? 'apply' : 'understand'

    qIdsToClearMapping.push(existingRow.id)
    if (kuRow) {
      origMappingRows.push({
        question_id: existingRow.id,
        knowledge_unit_id: kuRow.id,
        cognitive_level: cog,
      })
    }

    const takeaway = kuRow ? `${kuRow.title}: ${String(q.why || '').split(/(?<=\.)\s+/)[0].slice(0, 180)}` : ''
    const srcCite = q.source ? `${q.source}${q.page ? ` (PDF tr. ${q.page})` : ''}` : 'Ngân hàng PLĐC gốc'
    await db
      .from('vnu_questions')
      .update({
        key_takeaway: takeaway,
        source_citation: srcCite,
        verification_status: 'verified',
        cognitive_level: cog,
      })
      .eq('id', existingRow.id)

    for (const ck of extractCitedKeys(`${q.q} ${(q.options || []).join(' ')} ${q.why || ''}`)) {
      const la = legalByCiteKey[ck]
      if (la) {
        allLegalRefsToInsert.push({
          legal_article_id: la.id,
          knowledge_unit_id: kuRow?.id || null,
          question_id: existingRow.id,
          citation_label: la.article_number,
        })
      }
    }
  }

  if (qIdsToClearMapping.length > 0) {
    await db.from('vnu_question_knowledge_mappings').delete().in('question_id', qIdsToClearMapping)
  }
  if (origMappingRows.length > 0) {
    await db.from('vnu_question_knowledge_mappings').insert(origMappingRows)
  }
  console.log('3. Original 231 questions semantically remapped:', origMappingRows.length)

  // 5. LIVE: Upsert curated supplementary questions + options + mappings + legal refs
  let insertedSupp = 0
  let updatedSupp = 0
  for (const sq of balancedSupp) {
    const kuRow = kuBySlug[sq.kuSlug]
    if (!kuRow) throw new Error(`Missing KU for supplementary question: ${sq.kuSlug}`)
    const lessonMatch = sq.kuSlug.match(/^bai-(\d+)/)
    const lessonNum = lessonMatch ? Number(lessonMatch[1]) : 1
    const unitRow = unitBySort[lessonNum]
    const artRow = artBySlug[`bai-${lessonNum}`]
    const correctKey = String.fromCharCode(65 + Number(sq.correctIndex || 0))

    const optPayloads = sq.options.map((txt, idx) => ({
      option_key: String.fromCharCode(65 + idx),
      content_md: decorateWithLegalLinks(txt),
      is_correct: idx === sq.correctIndex,
      sort_order: idx,
    }))

    const payload = {
      subject_id: subjectId,
      unit_id: unitRow.id,
      theory_article_id: artRow ? artRow.id : null,
      legacy_id: sq.legacy_id,
      question_type: 'single_choice',
      stem_md: decorateWithLegalLinks(sq.stem_md),
      correct_answer_json: correctKey,
      explanation_md: `${decorateWithLegalLinks(sq.explanation_md)}\n\n**Kiến thức cần ghi nhớ:** ${decorateWithLegalLinks(sq.key_takeaway)}`,
      distractor_notes_md: decorateWithLegalLinks(sq.distractor_notes_md || ''),
      key_takeaway: decorateWithLegalLinks(sq.key_takeaway || ''),
      source_citation: sq.source_citation || 'Tài liệu ôn tập PLĐC (đối chiếu Đề cương & VBPL)',
      verification_status: 'verified',
      difficulty: sq.difficulty || 'medium',
      cognitive_level: sq.cognitive_level || 'understand',
      tags: [`Bài ${lessonNum}`, kuRow.title, 'Bổ sung bao phủ'],
      content_hash: computeQuestionHash(sq.stem_md, optPayloads),
      status: 'published',
      deleted_at: null,
      updated_at: new Date().toISOString(),
    }

    const existing = existingByLegacyId[sq.legacy_id]
    let qId = existing?.id
    if (qId) {
      const { error: uErr } = await db.from('vnu_questions').update(payload).eq('id', qId)
      if (uErr) throw uErr
      updatedSupp++
    } else {
      const { data: created, error: cErr } = await db.from('vnu_questions').insert(payload).select('id').single()
      if (cErr) throw cErr
      qId = created.id
      insertedSupp++
    }

    await db.from('vnu_question_options').delete().eq('question_id', qId)
    await db.from('vnu_question_options').insert(optPayloads.map((o) => ({ ...o, question_id: qId })))

    await db.from('vnu_question_knowledge_mappings').delete().eq('question_id', qId)
    await db.from('vnu_question_knowledge_mappings').insert({
      question_id: qId,
      knowledge_unit_id: kuRow.id,
      cognitive_level: sq.cognitive_level,
    })

    for (const ck of [...new Set([...(sq.citeKeys || []), ...extractCitedKeys(sq.stem_md + ' ' + sq.explanation_md)])]) {
      const la = legalByCiteKey[ck]
      if (la) {
        allLegalRefsToInsert.push({
          legal_article_id: la.id,
          knowledge_unit_id: kuRow.id,
          question_id: qId,
          citation_label: la.article_number,
        })
      }
    }
  }
  console.log(`4. Supplementary questions upserted: ${insertedSupp} inserted, ${updatedSupp} updated.`)

  // 6. Replace PLĐC vnu_legal_references cleanly so knowledge_unit_id & question_id & theory_article_id are 100% populated
  const plcdArtIds = (arts || []).map((a) => a.id)
  if (plcdArtIds.length > 0) {
    await db.from('vnu_legal_references').delete().in('theory_article_id', plcdArtIds)
  }
  const { data: plcdAllQs } = await db.from('vnu_questions').select('id').eq('subject_id', subjectId)
  const plcdQIds = (plcdAllQs || []).map((q) => q.id)
  if (plcdQIds.length > 0) {
    await db.from('vnu_legal_references').delete().in('question_id', plcdQIds)
  }
  // Batch insert deduplicated legal references
  const seenRefKey = new Set()
  const uniqueRefs = []
  for (const r of allLegalRefsToInsert) {
    const k = `${r.legal_article_id}|${r.theory_article_id || ''}|${r.knowledge_unit_id || ''}|${r.question_id || ''}`
    if (!seenRefKey.has(k)) {
      seenRefKey.add(k)
      uniqueRefs.push(r)
    }
  }
  for (let i = 0; i < uniqueRefs.length; i += 200) {
    await db.from('vnu_legal_references').insert(uniqueRefs.slice(i, i + 200))
  }
  console.log('5. Legal references synced:', uniqueRefs.length)

  // 7. Populate authentic Learning Objectives for EVERY published lesson (Bài 1..5) tied to real KUs
  await db.from('vnu_learning_objectives').delete().eq('subject_id', subjectId)
  const objectivesRows = []
  let objOrder = 0
  for (const ch of D.theoryChapters) {
    const unitRow = unitBySort[ch.lesson]
    if (!unitRow) continue
    for (const [secId, secTitle] of ch.sections) {
      const kuRow = kuBySlug[`bai-${ch.lesson}-${secId}`]
      objOrder++
      objectivesRows.push({
        subject_id: subjectId,
        unit_id: unitRow.id,
        knowledge_unit_id: kuRow?.id || null,
        title: `Nhận diện, phân biệt và vận dụng được nội dung: ${secTitle}`,
        sort_order: objOrder,
      })
    }
  }
  if (objectivesRows.length > 0) {
    await db.from('vnu_learning_objectives').insert(objectivesRows)
  }
  console.log('6. Learning objectives synced across Bài 1-5:', objectivesRows.length)

  // 8. Final live audit
  const [{ data: finalQkm }, { data: finalTkm }, { data: finalLrefs }, { data: finalSmaps }, { data: finalQs }] =
    await Promise.all([
      db.from('vnu_question_knowledge_mappings').select('*'),
      db.from('vnu_theory_knowledge_mappings').select('*'),
      db.from('vnu_legal_references').select('*'),
      db.from('vnu_knowledge_source_mappings').select('*'),
      db.from('vnu_questions').select('id,cognitive_level').eq('subject_id', subjectId).is('deleted_at', null),
    ])

  const finalAlerts = computeCoverageAlerts(kus || [], finalTkm || [], finalQkm || [], finalLrefs || [], finalSmaps || [])
  const cogSummary = { remember: 0, understand: 0, apply: 0 }
  for (const q of finalQs || []) cogSummary[q.cognitive_level] = (cogSummary[q.cognitive_level] || 0) + 1
  console.log('=== POST-REMEDIATION AUDIT ===')
  console.log('Total Questions:', (finalQs || []).length, '| Cognitive levels:', cogSummary)
  console.log('Remaining strict alerts:', finalAlerts.length)
}

if (process.argv.some((a) => a.replace(/\\/g, '/').endsWith('enrich-pldc-coverage-and-theory.mjs'))) {
  main().catch((err) => {
    console.error('❌ Enrichment failed:', err)
    process.exit(1)
  })
}
