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
    question_type: question.question_type,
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
