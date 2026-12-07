-- =========================================================================
-- MIGRATION 025: SENEXAM – ĐHQGHN DASHBOARD (vnu_* SCHEMA, RLS, STORAGE, SEED)
-- =========================================================================

-- 1. HỌC PHẦN (vnu_subjects)
CREATE TABLE IF NOT EXISTS public.vnu_subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  code TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT 'book',
  thumbnail_url TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  unit_label TEXT NOT NULL DEFAULT 'Chương',
  status TEXT NOT NULL DEFAULT 'coming_soon'
    CHECK (status IN ('draft', 'in_review', 'published', 'hidden', 'coming_soon', 'archived')),
  enable_theory BOOLEAN NOT NULL DEFAULT true,
  enable_exercise BOOLEAN NOT NULL DEFAULT true,
  enable_test BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. ĐƠN VỊ NỘI DUNG: CHƯƠNG / BÀI / TUẦN (vnu_units)
CREATE TABLE IF NOT EXISTS public.vnu_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.vnu_subjects(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.vnu_units(id) ON DELETE SET NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  unit_type TEXT NOT NULL DEFAULT 'chapter',
  description TEXT NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'in_review', 'published', 'hidden', 'archived')),
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subject_id, slug)
);

-- 3. NGUỒN TÀI LIỆU HỌC THUẬT (vnu_sources)
CREATE TABLE IF NOT EXISTS public.vnu_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID REFERENCES public.vnu_subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  author_or_org TEXT NOT NULL DEFAULT '',
  published_year INT,
  url_or_file TEXT NOT NULL DEFAULT '',
  knowledge_scope TEXT NOT NULL DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('unverified', 'verified', 'official_syllabus', 'editorial')),
  license_note TEXT NOT NULL DEFAULT '',
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. BÀI LÝ THUYẾT (vnu_theory_articles)
CREATE TABLE IF NOT EXISTS public.vnu_theory_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.vnu_subjects(id) ON DELETE CASCADE,
  unit_id UUID REFERENCES public.vnu_units(id) ON DELETE SET NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  content_md TEXT NOT NULL DEFAULT '',
  blocks_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  editorial_highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_ids UUID[] NOT NULL DEFAULT '{}'::uuid[],
  reading_time_minutes INT NOT NULL DEFAULT 5,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'in_review', 'published', 'hidden', 'archived')),
  sort_order INT NOT NULL DEFAULT 0,
  version INT NOT NULL DEFAULT 1,
  deleted_at TIMESTAMPTZ,
  author_id UUID,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subject_id, slug)
);

-- 5. NGÂN HÀNG CÂU HỎI ÔN TẬP (vnu_questions)
CREATE TABLE IF NOT EXISTS public.vnu_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.vnu_subjects(id) ON DELETE CASCADE,
  unit_id UUID REFERENCES public.vnu_units(id) ON DELETE SET NULL,
  theory_article_id UUID REFERENCES public.vnu_theory_articles(id) ON DELETE SET NULL,
  question_type TEXT NOT NULL DEFAULT 'single_choice'
    CHECK (question_type IN ('single_choice', 'multiple_choice', 'true_false', 'fill_blank', 'essay')),
  stem_md TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT '',
  correct_answer_json JSONB DEFAULT 'null'::jsonb,
  explanation_md TEXT NOT NULL DEFAULT '',
  distractor_notes_md TEXT NOT NULL DEFAULT '',
  difficulty TEXT NOT NULL DEFAULT 'medium'
    CHECK (difficulty IN ('easy', 'medium', 'hard')),
  tags TEXT[] NOT NULL DEFAULT '{}'::text[],
  source_id UUID REFERENCES public.vnu_sources(id) ON DELETE SET NULL,
  content_hash TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'in_review', 'published', 'hidden', 'archived')),
  deleted_at TIMESTAMPTZ,
  author_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. PHƯƠNG ÁN TRẢ LỜI (vnu_question_options)
CREATE TABLE IF NOT EXISTS public.vnu_question_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.vnu_questions(id) ON DELETE CASCADE,
  option_key TEXT NOT NULL,
  content_md TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT false,
  sort_order INT NOT NULL DEFAULT 0
);

-- 7. BỘ CÂU HỎI ÔN TẬP (vnu_exercise_sets)
CREATE TABLE IF NOT EXISTS public.vnu_exercise_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.vnu_subjects(id) ON DELETE CASCADE,
  unit_id UUID REFERENCES public.vnu_units(id) ON DELETE SET NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'in_review', 'published', 'hidden', 'archived')),
  sort_order INT NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subject_id, slug)
);

-- 8. QUAN HỆ CÂU HỎI – BỘ CÂU HỎI (vnu_exercise_set_items)
CREATE TABLE IF NOT EXISTS public.vnu_exercise_set_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  set_id UUID NOT NULL REFERENCES public.vnu_exercise_sets(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.vnu_questions(id) ON DELETE CASCADE,
  sort_order INT NOT NULL DEFAULT 0,
  UNIQUE (set_id, question_id)
);

-- 9. DANH MỤC ĐỀ KIỂM TRA (vnu_tests)
CREATE TABLE IF NOT EXISTS public.vnu_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.vnu_subjects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  test_type TEXT NOT NULL DEFAULT 'practice'
    CHECK (test_type IN ('midterm', 'final', 'practice', 'reference')),
  question_count INT NOT NULL DEFAULT 0,
  duration_minutes INT NOT NULL DEFAULT 45,
  source_label TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  exam_id TEXT NOT NULL DEFAULT '',
  external_url TEXT NOT NULL DEFAULT '',
  button_label TEXT NOT NULL DEFAULT 'Làm bài',
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'in_review', 'published', 'hidden', 'coming_soon', 'archived')),
  sort_order INT NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. TIẾN ĐỘ CÁ NHÂN (vnu_user_progress)
CREATE TABLE IF NOT EXISTS public.vnu_user_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.vnu_subjects(id) ON DELETE CASCADE,
  article_id UUID REFERENCES public.vnu_theory_articles(id) ON DELETE CASCADE,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  scroll_percent INT NOT NULL DEFAULT 0,
  last_position_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_accessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, article_id)
);

-- 11. LỊCH SỬ LUYỆN TẬP (vnu_user_attempts)
CREATE TABLE IF NOT EXISTS public.vnu_user_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.vnu_subjects(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.vnu_questions(id) ON DELETE CASCADE,
  exercise_set_id UUID REFERENCES public.vnu_exercise_sets(id) ON DELETE SET NULL,
  selected_answer_json JSONB DEFAULT 'null'::jsonb,
  is_correct BOOLEAN NOT NULL DEFAULT false,
  time_spent_sec INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. TÀI LIỆU ĐÃ LƯU (vnu_user_bookmarks)
CREATE TABLE IF NOT EXISTS public.vnu_user_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('article', 'question', 'test', 'subject')),
  item_id UUID NOT NULL,
  subject_id UUID REFERENCES public.vnu_subjects(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, item_type, item_id)
);

-- 13. HIGHLIGHT CÁ NHÂN (vnu_user_highlights)
CREATE TABLE IF NOT EXISTS public.vnu_user_highlights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  article_id UUID NOT NULL REFERENCES public.vnu_theory_articles(id) ON DELETE CASCADE,
  selected_text TEXT NOT NULL,
  prefix_context TEXT NOT NULL DEFAULT '',
  suffix_context TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT 'yellow' CHECK (color IN ('yellow', 'blue', 'green', 'pink')),
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. GHI CHÚ CÁ NHÂN (vnu_user_notes)
CREATE TABLE IF NOT EXISTS public.vnu_user_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  article_id UUID NOT NULL REFERENCES public.vnu_theory_articles(id) ON DELETE CASCADE,
  content TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, article_id)
);

-- 15. PHÂN QUYỀN ĐHQGHN DASHBOARD (vnu_user_roles)
CREATE TABLE IF NOT EXISTS public.vnu_user_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'student'
    CHECK (role IN ('student', 'editor', 'admin', 'super_admin')),
  granted_by UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. CẤU HÌNH HỆ THỐNG (vnu_settings)
CREATE TABLE IF NOT EXISTS public.vnu_settings (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. NHẬT KÝ QUẢN TRỊ (vnu_audit_logs)
CREATE TABLE IF NOT EXISTS public.vnu_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID,
  actor_email TEXT NOT NULL DEFAULT '',
  actor_role TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL DEFAULT '',
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDEXES HIỆU NĂNG
CREATE INDEX IF NOT EXISTS idx_vnu_subjects_status_sort
  ON public.vnu_subjects (status, sort_order) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_vnu_units_subject_status_sort
  ON public.vnu_units (subject_id, status, sort_order) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_vnu_theory_subject_status_sort
  ON public.vnu_theory_articles (subject_id, status, sort_order) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_vnu_questions_subject_status
  ON public.vnu_questions (subject_id, status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_vnu_questions_hash
  ON public.vnu_questions (content_hash) WHERE content_hash <> '';
CREATE INDEX IF NOT EXISTS idx_vnu_tests_subject_status_sort
  ON public.vnu_tests (subject_id, status, sort_order) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_vnu_progress_user_subject
  ON public.vnu_user_progress (user_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_vnu_attempts_user_subject
  ON public.vnu_user_attempts (user_id, subject_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_vnu_bookmarks_user
  ON public.vnu_user_bookmarks (user_id, item_type);
CREATE INDEX IF NOT EXISTS idx_vnu_highlights_user_article
  ON public.vnu_user_highlights (user_id, article_id);
CREATE INDEX IF NOT EXISTS idx_vnu_audit_created
  ON public.vnu_audit_logs (created_at DESC);

-- ROW LEVEL SECURITY (RLS)
ALTER TABLE public.vnu_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_theory_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_exercise_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_exercise_set_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_user_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_user_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_user_highlights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_user_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read only on published / coming_soon non-deleted content
DROP POLICY IF EXISTS vnu_subjects_public_read ON public.vnu_subjects;
CREATE POLICY vnu_subjects_public_read ON public.vnu_subjects
  FOR SELECT USING (deleted_at IS NULL AND status IN ('published', 'coming_soon'));

DROP POLICY IF EXISTS vnu_units_public_read ON public.vnu_units;
CREATE POLICY vnu_units_public_read ON public.vnu_units
  FOR SELECT USING (deleted_at IS NULL AND status = 'published');

DROP POLICY IF EXISTS vnu_sources_public_read ON public.vnu_sources;
CREATE POLICY vnu_sources_public_read ON public.vnu_sources
  FOR SELECT USING (true);

DROP POLICY IF EXISTS vnu_theory_public_read ON public.vnu_theory_articles;
CREATE POLICY vnu_theory_public_read ON public.vnu_theory_articles
  FOR SELECT USING (deleted_at IS NULL AND status = 'published');

DROP POLICY IF EXISTS vnu_exercise_sets_public_read ON public.vnu_exercise_sets;
CREATE POLICY vnu_exercise_sets_public_read ON public.vnu_exercise_sets
  FOR SELECT USING (deleted_at IS NULL AND status = 'published');

DROP POLICY IF EXISTS vnu_exercise_set_items_public_read ON public.vnu_exercise_set_items;
CREATE POLICY vnu_exercise_set_items_public_read ON public.vnu_exercise_set_items
  FOR SELECT USING (true);

DROP POLICY IF EXISTS vnu_tests_public_read ON public.vnu_tests;
CREATE POLICY vnu_tests_public_read ON public.vnu_tests
  FOR SELECT USING (deleted_at IS NULL AND status IN ('published', 'coming_soon'));

DROP POLICY IF EXISTS vnu_settings_public_read ON public.vnu_settings;
CREATE POLICY vnu_settings_public_read ON public.vnu_settings
  FOR SELECT USING (true);

-- User personal tables: strict owner-only policies
DROP POLICY IF EXISTS vnu_user_progress_owner ON public.vnu_user_progress;
CREATE POLICY vnu_user_progress_owner ON public.vnu_user_progress
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS vnu_user_attempts_owner ON public.vnu_user_attempts;
CREATE POLICY vnu_user_attempts_owner ON public.vnu_user_attempts
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS vnu_user_bookmarks_owner ON public.vnu_user_bookmarks;
CREATE POLICY vnu_user_bookmarks_owner ON public.vnu_user_bookmarks
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS vnu_user_highlights_owner ON public.vnu_user_highlights;
CREATE POLICY vnu_user_highlights_owner ON public.vnu_user_highlights
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS vnu_user_notes_owner ON public.vnu_user_notes;
CREATE POLICY vnu_user_notes_owner ON public.vnu_user_notes
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- SUPABASE STORAGE BUCKET (vnu-assets)
INSERT INTO storage.buckets (id, name, public)
VALUES ('vnu-assets', 'vnu-assets', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS vnu_assets_public_read ON storage.objects;
CREATE POLICY vnu_assets_public_read ON storage.objects
  FOR SELECT USING (bucket_id = 'vnu-assets');

-- SEED BAN ĐẦU (CHỈ 2 HỌC PHẦN BAN ĐẦU Ở TRẠNG THÁI COMING SOON — KHÔNG TẠO NỘI DUNG HỌC THUẬT GIẢ)
INSERT INTO public.vnu_subjects (slug, name, short_name, code, icon, description, unit_label, status, enable_theory, enable_exercise, enable_test, sort_order)
VALUES
  (
    'nha-nuoc-va-phap-luat-dai-cuong',
    'Nhà nước và Pháp luật đại cương',
    'PLĐC',
    'THL1057',
    'scale',
    'Học phần đại cương về lý luận chung nhà nước, pháp luật, hệ thống pháp luật Việt Nam và phòng chống tham nhũng.',
    'Bài',
    'coming_soon',
    true,
    true,
    true,
    1
  ),
  (
    'triet-hoc-mac-lenin',
    'Triết học Mác – Lênin',
    'Triết học',
    'PHI1006',
    'book-open',
    'Học phần lý luận chính trị cơ sở về chủ nghĩa duy vật biện chứng, phép biện chứng duy vật và chủ nghĩa duy vật lịch sử.',
    'Chương',
    'coming_soon',
    true,
    true,
    true,
    2
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.vnu_settings (key, value_json)
VALUES
  ('show_coming_soon', '{"enabled": true}'::jsonb),
  ('portal_notice', '{"text": "Cổng tài liệu học tập sinh viên — Powered by SenExam. Đây là công cụ hỗ trợ học tập độc lập, không phải cổng vận hành chính thức của ĐHQGHN."}'::jsonb)
ON CONFLICT (key) DO NOTHING;
