export type VnuRole = 'student' | 'editor' | 'admin' | 'super_admin'

export {
  VNU_ROLE_RANK,
  VNU_ROLES,
  VNU_CONTENT_STATUSES,
  VNU_SUBJECT_STATUSES,
  VNU_QUESTION_TYPES,
  VNU_DIFFICULTIES,
  VNU_TEST_TYPES,
  hasMinRole,
  canManageDrafts,
  canPublishContent,
  canManageUsers,
  slugifyVi,
  validateSafeRedirectUrl,
  sanitizeTheoryHtml,
  normalizeAnswerText,
  computeQuestionHash,
  parseBulkQuestions,
  gradeExerciseAnswer,
  stripQuestionAnswersForStudent,
} from './dhqghnUtils.mjs'
