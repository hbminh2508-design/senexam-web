-- =========================================================================
-- MIGRATION 027: ĐHQGHN DISPLAY PREFERENCES, MISTAKE NOTEBOOK & QUESTION ENRICHMENT
-- =========================================================================

-- 1. Tùy chọn hiển thị giao diện học tập theo tài khoản (mặc định nguồn tham khảo TẮT)
CREATE TABLE IF NOT EXISTS public.vnu_user_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  show_sources BOOLEAN NOT NULL DEFAULT false,
  show_editorial_highlights BOOLEAN NOT NULL DEFAULT true,
  show_personal_highlights BOOLEAN NOT NULL DEFAULT true,
  show_examples BOOLEAN NOT NULL DEFAULT true,
  show_trap_notes BOOLEAN NOT NULL DEFAULT true,
  show_inline_quizzes BOOLEAN NOT NULL DEFAULT true,
  focus_mode BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Sổ tay lỗi sai cá nhân theo câu hỏi & đơn vị kiến thức
CREATE TABLE IF NOT EXISTS public.vnu_user_mistakes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.vnu_subjects(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.vnu_questions(id) ON DELETE CASCADE,
  knowledge_unit_id UUID REFERENCES public.vnu_knowledge_units(id) ON DELETE SET NULL,
  last_selected_answer_json JSONB,
  wrong_count INT NOT NULL DEFAULT 1,
  error_reason TEXT NOT NULL DEFAULT 'unknown'
    CHECK (error_reason IN (
      'forgot_definition',
      'concept_confusion',
      'missed_condition',
      'missed_exception',
      'misunderstood_scenario',
      'unknown'
    )),
  last_wrong_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_reviewed_at TIMESTAMPTZ,
  resolved BOOLEAN NOT NULL DEFAULT false,
  UNIQUE (user_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_vnu_user_mistakes_user_subj
  ON public.vnu_user_mistakes (user_id, subject_id, resolved, last_wrong_at DESC);

-- 3. Mở rộng trường kiến thức cần ghi nhớ, nguồn kiểm chứng và trạng thái duyệt trên câu hỏi
ALTER TABLE public.vnu_questions
  ADD COLUMN IF NOT EXISTS key_takeaway TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS source_citation TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'verified'
    CHECK (verification_status IN ('verified', 'pending_review', 'needs_verification'));

-- 4. RLS cho vnu_user_preferences & vnu_user_mistakes
ALTER TABLE public.vnu_user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_user_mistakes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "vnu_user_preferences_self" ON public.vnu_user_preferences;
CREATE POLICY "vnu_user_preferences_self"
  ON public.vnu_user_preferences
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "vnu_user_mistakes_self" ON public.vnu_user_mistakes;
CREATE POLICY "vnu_user_mistakes_self"
  ON public.vnu_user_mistakes
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
