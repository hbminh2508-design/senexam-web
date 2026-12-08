/**
 * Shared pure utilities for SENEXAM – ĐHQGHN Dashboard
 * Used across server Route Handlers, client components, and Node tests.
 */

export const VNU_ROLE_RANK = {
  student: 1,
  editor: 2,
  admin: 3,
  super_admin: 4,
}

export const VNU_ROLES = ['student', 'editor', 'admin', 'super_admin']

export const VNU_CONTENT_STATUSES = ['draft', 'in_review', 'published', 'hidden', 'archived']
export const VNU_SUBJECT_STATUSES = ['draft', 'in_review', 'published', 'hidden', 'coming_soon', 'archived']
export const VNU_QUESTION_TYPES = ['single_choice', 'multiple_choice', 'true_false', 'fill_blank', 'essay']
export const VNU_DIFFICULTIES = ['easy', 'medium', 'hard']
export const VNU_TEST_TYPES = ['midterm', 'final', 'practice', 'reference']

export function hasMinRole(role, minRole) {
  const r = VNU_ROLE_RANK[String(role || 'student').toLowerCase()] || 0
  const m = VNU_ROLE_RANK[String(minRole || 'student').toLowerCase()] || 99
  return r >= m
}

export function canManageDrafts(role) {
  return hasMinRole(role, 'editor')
}

export function canPublishContent(role) {
  return hasMinRole(role, 'admin')
}

export function canManageUsers(role) {
  return hasMinRole(role, 'super_admin')
}

export function slugifyVi(text) {
  if (!text || typeof text !== 'string') return ''
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

export function validateSafeRedirectUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { valid: false, reason: 'URL trống' }
  }
  const trimmed = rawUrl.trim()
  if (!trimmed) {
    return { valid: false, reason: 'URL trống' }
  }

  // Block dangerous schemes and protocol-relative open redirects
  const lower = trimmed.toLowerCase()
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    trimmed.startsWith('//')
  ) {
    return { valid: false, reason: 'URL không hợp lệ hoặc tiềm ẩn rủi ro bảo mật' }
  }

  if (trimmed.startsWith('/')) {
    return { valid: true, url: trimmed, isExternal: false }
  }

  try {
    const parsed = new URL(trimmed)
    const isLocalhost =
      parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'
    if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && isLocalhost)) {
      return { valid: true, url: parsed.toString(), isExternal: true }
    }
    return { valid: false, reason: 'URL ngoài hệ thống bắt buộc sử dụng HTTPS' }
  } catch {
    return { valid: false, reason: 'Định dạng URL không hợp lệ' }
  }
}

export function sanitizeTheoryHtml(input) {
  if (!input || typeof input !== 'string') return ''
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?>[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[\s\S]*?>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1=$2#$2')
}

export function normalizeAnswerText(val) {
  return String(val ?? '')
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

/**
 * Computes a deterministic 64-bit hex fingerprint for question duplicate detection.
 * Works synchronously in both Node and browser runtimes.
 */
export function computeQuestionHash(stemMd, options = []) {
  const normalizedStem = normalizeAnswerText(stemMd)
  const normalizedOptions = Array.isArray(options)
    ? options
        .map((o) => normalizeAnswerText(typeof o === 'string' ? o : o?.content_md || o?.content || ''))
        .filter(Boolean)
        .sort()
        .join('|')
    : ''
  const payload = `${normalizedStem}::${normalizedOptions}`

  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0')
}

function parseCsvLines(csvText) {
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false
  const text = csvText.replace(/^\uFEFF/, '')

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const next = text[i + 1]
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        field += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\r' && next === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
      i++
    } else if (ch === '\n' || ch === '\r') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else {
      field += ch
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.some((cell) => String(cell).trim() !== ''))
}

export function parseBulkQuestions(raw, format = 'json') {
  const items = []
  const errors = []

  let rawRows = []
  if (format === 'json') {
    try {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
      if (!Array.isArray(parsed)) {
        return { items: [], errors: [{ row: 0, error: 'JSON phải là một mảng danh sách câu hỏi.' }] }
      }
      rawRows = parsed
    } catch (e) {
      return { items: [], errors: [{ row: 0, error: `JSON không hợp lệ: ${e.message}` }] }
    }
  } else if (format === 'csv') {
    const csvRows = parseCsvLines(String(raw || ''))
    if (csvRows.length < 2) {
      return { items: [], errors: [{ row: 0, error: 'CSV cần có dòng tiêu đề và ít nhất 1 dòng dữ liệu.' }] }
    }
    const headers = csvRows[0].map((h) => h.trim().toLowerCase())
    for (let i = 1; i < csvRows.length; i++) {
      const obj = {}
      headers.forEach((h, idx) => {
        obj[h] = csvRows[i][idx] ?? ''
      })
      rawRows.push(obj)
    }
  } else {
    return { items: [], errors: [{ row: 0, error: 'Định dạng không được hỗ trợ (chỉ hỗ trợ JSON hoặc CSV).' }] }
  }

  const seenHashes = new Set()

  rawRows.forEach((entry, idx) => {
    const rowNum = idx + 1
    const stemMd = String(entry.stem_md || entry.stem || entry.question || '').trim()
    if (!stemMd) {
      errors.push({ row: rowNum, error: 'Thiếu nội dung câu hỏi (stem_md).' })
      return
    }

    const qType = String(entry.question_type || entry.type || 'single_choice').trim()
    if (!VNU_QUESTION_TYPES.includes(qType)) {
      errors.push({ row: rowNum, error: `Loại câu hỏi không hợp lệ: ${qType}` })
      return
    }

    const difficulty = VNU_DIFFICULTIES.includes(String(entry.difficulty || '').trim())
      ? String(entry.difficulty).trim()
      : 'medium'

    // Build options array
    let options = []
    if (Array.isArray(entry.options)) {
      options = entry.options.map((o, oIdx) => ({
        option_key: String(o.option_key || o.key || String.fromCharCode(65 + oIdx)).trim(),
        content_md: String(o.content_md || o.content || '').trim(),
        is_correct: Boolean(o.is_correct),
        sort_order: oIdx,
      }))
    } else {
      const keys = ['A', 'B', 'C', 'D', 'E', 'F']
      const correctRaw = String(entry.correct_answer || entry.answer || '').trim().toUpperCase()
      const correctKeys = correctRaw.split(/[;,|]/).map((s) => s.trim()).filter(Boolean)
      keys.forEach((k, oIdx) => {
        const val = entry[`option_${k.toLowerCase()}`] || entry[k.toLowerCase()] || ''
        if (String(val).trim()) {
          options.push({
            option_key: k,
            content_md: String(val).trim(),
            is_correct: correctKeys.includes(k),
            sort_order: oIdx,
          })
        }
      })
    }

    let correctAnswerJson = entry.correct_answer_json ?? null
    if (correctAnswerJson === null) {
      if (qType === 'single_choice' || qType === 'true_false') {
        const found = options.find((o) => o.is_correct)
        correctAnswerJson = found ? found.option_key : String(entry.correct_answer || entry.answer || '').trim()
      } else if (qType === 'multiple_choice') {
        correctAnswerJson = options.filter((o) => o.is_correct).map((o) => o.option_key)
      } else {
        correctAnswerJson = String(entry.correct_answer || entry.answer || '').trim()
      }
    }

    const tagsRaw = entry.tags
    const tags = Array.isArray(tagsRaw)
      ? tagsRaw.map((t) => String(t).trim()).filter(Boolean)
      : String(tagsRaw || '')
          .split(/[;,]/)
          .map((t) => t.trim())
          .filter(Boolean)

    const hash = computeQuestionHash(stemMd, options)
    const isBatchDuplicate = seenHashes.has(hash)
    seenHashes.add(hash)

    items.push({
      row: rowNum,
      question_type: qType,
      stem_md: stemMd,
      image_url: String(entry.image_url || '').trim(),
      options,
      correct_answer_json: correctAnswerJson,
      explanation_md: String(entry.explanation_md || entry.explanation || '').trim(),
      distractor_notes_md: String(entry.distractor_notes_md || '').trim(),
      difficulty,
      tags,
      content_hash: hash,
      is_batch_duplicate: isBatchDuplicate,
    })
  })

  return { items, errors }
}

export function gradeExerciseAnswer(question, options = [], selectedAnswer) {
  const type = question?.question_type || 'single_choice'

  if (type === 'single_choice' || type === 'true_false') {
    const correctOption = options.find((o) => o.is_correct)
    const correctKey = correctOption ? String(correctOption.option_key) : String(question?.correct_answer_json ?? '')
    const isCorrect = normalizeAnswerText(selectedAnswer) !== '' &&
      normalizeAnswerText(selectedAnswer) === normalizeAnswerText(correctKey)
    return {
      isCorrect,
      correctAnswer: correctKey,
    }
  }

  if (type === 'multiple_choice') {
    const correctKeys = options
      .filter((o) => o.is_correct)
      .map((o) => normalizeAnswerText(o.option_key))
      .sort()
    const fallbackKeys = Array.isArray(question?.correct_answer_json)
      ? question.correct_answer_json.map((k) => normalizeAnswerText(k)).sort()
      : []
    const expected = correctKeys.length > 0 ? correctKeys : fallbackKeys
    const actual = Array.isArray(selectedAnswer)
      ? [...new Set(selectedAnswer.map((k) => normalizeAnswerText(k)))].sort()
      : []
    const isCorrect =
      expected.length > 0 &&
      expected.length === actual.length &&
      expected.every((k, i) => k === actual[i])
    return {
      isCorrect,
      correctAnswer: options.filter((o) => o.is_correct).map((o) => o.option_key),
    }
  }

  if (type === 'fill_blank') {
    const expectedRaw = question?.correct_answer_json
    const acceptedList = Array.isArray(expectedRaw) ? expectedRaw : [expectedRaw]
    const normSelected = normalizeAnswerText(selectedAnswer)
    const isCorrect =
      normSelected !== '' &&
      acceptedList.some((ans) => normalizeAnswerText(ans) === normSelected)
    return {
      isCorrect,
      correctAnswer: expectedRaw ?? '',
    }
  }

  // Essay is self-reviewed against sample answer
  const hasAnswer = normalizeAnswerText(selectedAnswer).length > 0
  return {
    isCorrect: hasAnswer,
    correctAnswer: question?.correct_answer_json ?? '',
    isSelfReview: true,
  }
}

export function stripQuestionAnswersForStudent(question, options = []) {
  return {
    id: question.id,
    subject_id: question.subject_id,
    unit_id: question.unit_id,
    theory_article_id: question.theory_article_id,
    legacy_id: question.legacy_id || '',
    question_type: question.question_type,
    cognitive_level: question.cognitive_level || 'understand',
    stem_md: question.stem_md,
    image_url: question.image_url,
    difficulty: question.difficulty,
    tags: question.tags || [],
    options: (options || []).map((opt) => ({
      id: opt.id,
      option_key: opt.option_key,
      content_md: opt.content_md,
      sort_order: opt.sort_order,
    })),
  }
}

/**
 * Chấm đáp án an toàn theo ID phương án (option.id) hoặc option_key.
 * Đảm bảo khi đảo thứ tự phương án (shuffle options), đáp án luôn chính xác 100%.
 */
export function gradeExerciseAnswerByOptionId(question, options = [], selectedAnswer) {
  const type = question?.question_type || 'single_choice'

  if (type === 'single_choice' || type === 'true_false') {
    const correctOption = options.find((o) => o.is_correct)
    if (!correctOption) {
      return gradeExerciseAnswer(question, options, selectedAnswer)
    }
    const selNorm = normalizeAnswerText(selectedAnswer)
    const matchedById = options.find((o) => normalizeAnswerText(o.id) === selNorm)
    const isCorrect = matchedById
      ? matchedById.id === correctOption.id
      : selNorm !== '' && selNorm === normalizeAnswerText(correctOption.option_key)
    return {
      isCorrect,
      correctAnswer: correctOption.option_key,
      correctOptionId: correctOption.id,
    }
  }

  if (type === 'multiple_choice') {
    const correctOpts = options.filter((o) => o.is_correct)
    if (correctOpts.length === 0) {
      return gradeExerciseAnswer(question, options, selectedAnswer)
    }
    const actualList = Array.isArray(selectedAnswer) ? selectedAnswer : []
    const expectedIds = new Set(correctOpts.map((o) => String(o.id)))
    const expectedKeys = new Set(correctOpts.map((o) => normalizeAnswerText(o.option_key)))
    const allMatchById = actualList.every((val) => options.some((o) => String(o.id) === String(val)))

    let isCorrect = false
    if (allMatchById) {
      const actualIds = new Set(actualList.map((v) => String(v)))
      isCorrect = actualIds.size === expectedIds.size && [...expectedIds].every((id) => actualIds.has(id))
    } else {
      const actualKeys = new Set(actualList.map((v) => normalizeAnswerText(v)))
      isCorrect = actualKeys.size === expectedKeys.size && [...expectedKeys].every((k) => actualKeys.has(k))
    }

    return {
      isCorrect,
      correctAnswer: correctOpts.map((o) => o.option_key),
      correctOptionIds: correctOpts.map((o) => o.id),
    }
  }

  return gradeExerciseAnswer(question, options, selectedAnswer)
}

export const SRS_INTERVALS_DAYS = [1, 3, 7, 14]

export function computeNextSrsSchedule(isCorrect, prevIntervalDays = 1, prevRepetitions = 0, nowMs = Date.now()) {
  if (!isCorrect) {
    const nextReviewAt = new Date(nowMs + 1 * 24 * 60 * 60 * 1000).toISOString()
    return {
      intervalDays: 1,
      repetitions: 0,
      nextReviewAt,
    }
  }
  const nextRep = Math.max(0, Number(prevRepetitions) || 0) + 1
  const idx = Math.min(nextRep - 1, SRS_INTERVALS_DAYS.length - 1)
  const intervalDays = SRS_INTERVALS_DAYS[idx] || Math.max(14, (Number(prevIntervalDays) || 14) * 2)
  const nextReviewAt = new Date(nowMs + intervalDays * 24 * 60 * 60 * 1000).toISOString()
  return {
    intervalDays,
    repetitions: nextRep,
    nextReviewAt,
  }
}

/**
 * Xác định trạng thái nắm vững một đơn vị kiến thức.
 * Quy tắc: 1 câu trả lời đúng CHƯA đủ để kết luận "mastered" — cần >= 2 câu đúng, tỷ lệ >= 75% và streak >= 2.
 */
export function computeKnowledgeMasteryStatus({
  hasRead = false,
  attemptsCount = 0,
  correctCount = 0,
  streak = 0,
  isDueReview = false,
} = {}) {
  if (attemptsCount === 0) {
    return hasRead ? 'untested' : 'not_started'
  }
  const accuracy = correctCount / Math.max(1, attemptsCount)
  if (isDueReview) return 'due_review'
  if (correctCount >= 2 && accuracy >= 0.75 && streak >= 2) {
    return 'mastered'
  }
  return 'needs_review'
}

export function computeCoverageAlerts(
  knowledgeUnits = [],
  theoryMappings = [],
  questionMappings = [],
  legalRefs = [],
  sourceMappings = []
) {
  const theorySet = new Set(theoryMappings.map((m) => m.knowledge_unit_id))
  const qByKu = new Map()
  for (const qm of questionMappings) {
    const list = qByKu.get(qm.knowledge_unit_id) || []
    list.push(qm)
    qByKu.set(qm.knowledge_unit_id, list)
  }
  const legalByKu = new Set(legalRefs.filter((r) => r.knowledge_unit_id).map((r) => r.knowledge_unit_id))
  const srcByKu = new Set(sourceMappings.map((s) => s.knowledge_unit_id))

  const alerts = []
  for (const ku of knowledgeUnits) {
    const hasTheory = theorySet.has(ku.id)
    const qs = qByKu.get(ku.id) || []
    const rememberCount = qs.filter((q) => q.cognitive_level === 'remember').length
    const understandCount = qs.filter((q) => q.cognitive_level === 'understand').length
    const applyCount = qs.filter((q) => q.cognitive_level === 'apply').length
    const hasSource = srcByKu.has(ku.id)
    const hasLegal = legalByKu.has(ku.id)

    const issues = []
    const codes = []
    if (!hasTheory) {
      issues.push('Chưa có bài lý thuyết')
      codes.push('NO_THEORY')
    }
    if (qs.length === 0) {
      issues.push('Chưa có câu hỏi kiểm tra')
      codes.push('NO_QUESTIONS')
    }
    if (!hasSource) {
      issues.push('Chưa gắn nguồn đối chiếu')
      codes.push('NO_SOURCE')
    }
    if (ku.verification_status !== 'verified' && ku.verification_status !== 'official_syllabus') {
      issues.push('Nguồn chưa kiểm chứng')
      codes.push('UNVERIFIED')
    }
    if (ku.is_trap_prone && applyCount === 0) {
      issues.push('Mục dễ nhầm nhưng chưa có câu vận dụng')
      codes.push('TRAP_NO_APPLY')
    }

    const cognitiveGaps = []
    if (rememberCount < 2) cognitiveGaps.push('Thiếu câu nhận biết (<2)')
    if (understandCount < 2) cognitiveGaps.push('Thiếu câu thông hiểu (<2)')
    if (applyCount < 2) cognitiveGaps.push('Ít câu vận dụng (<2)')

    if (issues.length > 0) {
      alerts.push({
        knowledgeUnitId: ku.id,
        title: ku.title,
        unitId: ku.unit_id,
        issues,
        codes,
        cognitiveGaps,
        counts: { total: qs.length, remember: rememberCount, understand: understandCount, apply: applyCount },
        hasTheory,
        hasSource,
        hasLegal,
      })
    }
  }
  return alerts
}

/**
 * Chuẩn hóa chuỗi tiếng Việt bỏ dấu để hỗ trợ tìm kiếm không dấu & đối chiếu từ khóa.
 */
export function stripVietnameseDiacritics(input) {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Chấm điểm khớp từ khóa tiếng Việt: ưu tiên cụm từ chính xác (có dấu & không dấu) trước khớp từng từ rời.
 */
export function scoreVietnameseSearchMatch(text, query) {
  const qRaw = String(query || '').toLowerCase().replace(/\s+/g, ' ').trim()
  const qNorm = stripVietnameseDiacritics(query)
  if (!qNorm) return 0

  const tRaw = String(text || '').toLowerCase().replace(/\s+/g, ' ')
  const tNorm = stripVietnameseDiacritics(text)

  let score = 0
  if (qRaw && tRaw.includes(qRaw)) {
    score += 120
  } else if (tNorm.includes(qNorm)) {
    score += 90
  }

  const tokens = qNorm.split(' ').filter((tok) => tok.length >= 2)
  if (tokens.length > 0) {
    let hitCount = 0
    for (const tok of tokens) {
      if (tNorm.includes(tok)) hitCount++
    }
    if (hitCount === tokens.length) {
      score += 40 + tokens.length * 5
    } else if (hitCount > 0 && score === 0) {
      // Chỉ tính điểm một phần nếu khớp >= 50% số từ khóa
      if (hitCount >= Math.ceil(tokens.length / 2)) {
        score += hitCount * 10
      }
    }
  }

  return score
}

/**
 * Chọn bộ câu hỏi theo ma trận bao phủ ("Ôn không bỏ sót kiến thức").
 * Thứ tự ưu tiên:
 * 1. ĐVKT chưa từng kiểm tra -> 2. ĐVKT thuộc bài chưa đọc xong ->
 * 3. ĐVKT yếu (needs_review / điểm thấp) -> 4. ĐVKT dễ nhầm ->
 * 5. ĐVKT trọng tâm -> 6. ĐVKT đến hạn SRS / lâu chưa ôn.
 * Đảm bảo round-robin đa dạng chủ đề + mức độ nhận thức và tránh lặp câu vừa làm đúng.
 */
export function selectCoveragePracticeQuestions({
  questions = [],
  knowledgeUnits = [],
  questionMappings = [],
  masteryMap = {},
  completedArticleIds = new Set(),
  theoryMappings = [],
  reviewQueueMap = {},
  recentCorrectIds = new Set(),
  limit = 20,
} = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100)
  if (!Array.isArray(questions) || questions.length === 0) return []

  const qById = new Map()
  for (const q of questions) qById.set(q.id, q)

  const kuByQuestion = new Map()
  const qsByKu = new Map()
  for (const m of questionMappings || []) {
    const q = qById.get(m.question_id)
    if (!q) continue
    if (!kuByQuestion.has(q.id)) kuByQuestion.set(q.id, m.knowledge_unit_id)
    const list = qsByKu.get(m.knowledge_unit_id) || []
    list.push({ ...q, cognitive_level: m.cognitive_level || q.cognitive_level || 'understand' })
    qsByKu.set(m.knowledge_unit_id, list)
  }

  const readKuIds = new Set()
  for (const tm of theoryMappings || []) {
    if (completedArticleIds instanceof Set ? completedArticleIds.has(tm.theory_article_id) : false) {
      readKuIds.add(tm.knowledge_unit_id)
    }
  }

  const nowMs = Date.now()
  const rankedKus = (knowledgeUnits || [])
    .map((ku) => {
      const m = masteryMap[ku.id] || null
      const rq = reviewQueueMap[ku.id] || null
      const attempts = m?.attempts_count || 0
      const isWeak = m?.status === 'needs_review' || (attempts > 0 && (m?.mastery_score || 0) < 75)
      const isUnread = !readKuIds.has(ku.id)
      const isDueSrs = Boolean(rq && new Date(rq.next_review_at).getTime() <= nowMs)

      let priority = 0
      if (attempts === 0) priority += 600
      if (isUnread) priority += 250
      if (isWeak) priority += 200
      if (ku.is_trap_prone) priority += 120
      if (ku.verification_status === 'verified') priority += 40
      if (isDueSrs) priority += 90
      // Prefer lower mastery score within the same tier
      priority += Math.max(0, 100 - (m?.mastery_score || 0)) * 0.5

      return { ku, priority, pool: qsByKu.get(ku.id) || [] }
    })
    .filter((entry) => entry.pool.length > 0)
    .sort((a, b) => b.priority - a.priority)

  const picked = []
  const pickedIds = new Set()
  const cogCounts = { remember: 0, understand: 0, apply: 0 }

  // Round-robin through prioritized KUs excluding recently-correct questions first, so untested/weak KUs always win
  let pass = 0
  while (picked.length < safeLimit && pass < 6) {
    let addedInPass = false
    for (const entry of rankedKus) {
      if (picked.length >= safeLimit) break
      const freshCandidates = entry.pool.filter(
        (q) => !pickedIds.has(q.id) && !(recentCorrectIds instanceof Set && recentCorrectIds.has(q.id))
      )
      if (freshCandidates.length === 0) continue

      // Pick cognitive level least represented so far in the session
      freshCandidates.sort((a, b) => {
        const ca = cogCounts[a.cognitive_level] ?? 99
        const cb = cogCounts[b.cognitive_level] ?? 99
        return ca - cb
      })

      const chosen = freshCandidates[0]
      if (chosen) {
        picked.push(chosen)
        pickedIds.add(chosen.id)
        const lvl = chosen.cognitive_level || 'understand'
        cogCounts[lvl] = (cogCounts[lvl] || 0) + 1
        addedInPass = true
      }
    }
    if (!addedInPass) break
    pass++
  }

  // Fill any remaining slots with leftover published questions if KUs didn't cover everything
  if (picked.length < safeLimit) {
    for (const q of questions) {
      if (picked.length >= safeLimit) break
      if (!pickedIds.has(q.id) && !(recentCorrectIds instanceof Set && recentCorrectIds.has(q.id))) {
        picked.push(q)
        pickedIds.add(q.id)
      }
    }
    for (const q of questions) {
      if (picked.length >= safeLimit) break
      if (!pickedIds.has(q.id)) {
        picked.push(q)
        pickedIds.add(q.id)
      }
    }
  }

  return picked
}
