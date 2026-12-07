-- =========================================================================
-- MIGRATION 026: ĐHQGHN DASHBOARD — KNOWLEDGE MATRIX, LEGAL LIBRARY, MASTERY & PLĐC SLUG
-- =========================================================================

-- 1. Chuẩn hóa slug học phần PLĐC thành 'pldc' (tận dụng bản ghi có sẵn, không tạo trùng)
UPDATE public.vnu_subjects
SET
  slug = 'pldc',
  short_name = 'PLĐC',
  code = 'THL1057',
  unit_label = 'Bài',
  updated_at = NOW()
WHERE slug = 'nha-nuoc-va-phap-luat-dai-cuong'
  AND NOT EXISTS (SELECT 1 FROM public.vnu_subjects WHERE slug = 'pldc');

-- 2. Mở rộng cột mapping idempotent & mức độ nhận thức trên các bảng sẵn có
ALTER TABLE public.vnu_theory_articles
  ADD COLUMN IF NOT EXISTS legacy_id TEXT NOT NULL DEFAULT '';

ALTER TABLE public.vnu_questions
  ADD COLUMN IF NOT EXISTS legacy_id TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS cognitive_level TEXT NOT NULL DEFAULT 'understand'
    CHECK (cognitive_level IN ('remember', 'understand', 'apply'));

CREATE INDEX IF NOT EXISTS idx_vnu_theory_legacy_id
  ON public.vnu_theory_articles (subject_id, legacy_id) WHERE legacy_id <> '';

CREATE INDEX IF NOT EXISTS idx_vnu_questions_legacy_id
  ON public.vnu_questions (subject_id, legacy_id) WHERE legacy_id <> '';

-- 3. ĐƠN VỊ KIẾN THỨC (vnu_knowledge_units)
CREATE TABLE IF NOT EXISTS public.vnu_knowledge_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.vnu_subjects(id) ON DELETE CASCADE,
  unit_id UUID REFERENCES public.vnu_units(id) ON DELETE SET NULL,
  legacy_section_id TEXT NOT NULL DEFAULT '',
  topic_code TEXT NOT NULL DEFAULT '',
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  is_trap_prone BOOLEAN NOT NULL DEFAULT false,
  verification_status TEXT NOT NULL DEFAULT 'verified'
    CHECK (verification_status IN ('unverified', 'verified', 'needs_verification', 'official_syllabus')),
  status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'in_review', 'published', 'hidden', 'archived')),
  sort_order INT NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subject_id, slug)
);

-- 4. MỤC TIÊU HỌC TẬP / CHECKLIST KIẾN THỨC (vnu_learning_objectives)
CREATE TABLE IF NOT EXISTS public.vnu_learning_objectives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  knowledge_unit_id UUID REFERENCES public.vnu_knowledge_units(id) ON DELETE CASCADE,
  unit_id UUID REFERENCES public.vnu_units(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.vnu_subjects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. ÁNH XẠ ĐƠN VỊ KIẾN THỨC – NGUỒN (vnu_knowledge_source_mappings)
CREATE TABLE IF NOT EXISTS public.vnu_knowledge_source_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  knowledge_unit_id UUID NOT NULL REFERENCES public.vnu_knowledge_units(id) ON DELETE CASCADE,
  source_id UUID NOT NULL REFERENCES public.vnu_sources(id) ON DELETE CASCADE,
  page_or_section TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  UNIQUE (knowledge_unit_id, source_id, page_or_section)
);

-- 6. ÁNH XẠ LÝ THUYẾT – ĐƠN VỊ KIẾN THỨC (vnu_theory_knowledge_mappings)
CREATE TABLE IF NOT EXISTS public.vnu_theory_knowledge_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  theory_article_id UUID NOT NULL REFERENCES public.vnu_theory_articles(id) ON DELETE CASCADE,
  knowledge_unit_id UUID NOT NULL REFERENCES public.vnu_knowledge_units(id) ON DELETE CASCADE,
  UNIQUE (theory_article_id, knowledge_unit_id)
);

-- 7. ÁNH XẠ CÂU HỎI – ĐƠN VỊ KIẾN THỨC (vnu_question_knowledge_mappings)
CREATE TABLE IF NOT EXISTS public.vnu_question_knowledge_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.vnu_questions(id) ON DELETE CASCADE,
  knowledge_unit_id UUID NOT NULL REFERENCES public.vnu_knowledge_units(id) ON DELETE CASCADE,
  cognitive_level TEXT NOT NULL DEFAULT 'understand'
    CHECK (cognitive_level IN ('remember', 'understand', 'apply')),
  UNIQUE (question_id, knowledge_unit_id)
);

-- 8. VĂN BẢN PHÁP LUẬT (vnu_legal_documents)
CREATE TABLE IF NOT EXISTS public.vnu_legal_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID REFERENCES public.vnu_subjects(id) ON DELETE SET NULL,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  short_title TEXT NOT NULL DEFAULT '',
  doc_type TEXT NOT NULL DEFAULT 'law',
  issuing_body TEXT NOT NULL DEFAULT '',
  issue_date TEXT NOT NULL DEFAULT '',
  effective_date TEXT NOT NULL DEFAULT '',
  official_source_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'published', 'hidden', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. PHIÊN BẢN VĂN BẢN PHÁP LUẬT (vnu_legal_document_versions)
CREATE TABLE IF NOT EXISTS public.vnu_legal_document_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.vnu_legal_documents(id) ON DELETE CASCADE,
  version_label TEXT NOT NULL,
  is_course_version BOOLEAN NOT NULL DEFAULT true,
  is_current_law BOOLEAN NOT NULL DEFAULT true,
  effective_status TEXT NOT NULL DEFAULT 'in_force'
    CHECK (effective_status IN ('in_force', 'amended', 'repealed', 'needs_verification')),
  amendment_note TEXT NOT NULL DEFAULT '',
  diff_warning TEXT NOT NULL DEFAULT '',
  effective_date TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (document_id, version_label)
);

-- 10. ĐIỀU LUẬT (vnu_legal_articles)
CREATE TABLE IF NOT EXISTS public.vnu_legal_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.vnu_legal_documents(id) ON DELETE CASCADE,
  version_id UUID REFERENCES public.vnu_legal_document_versions(id) ON DELETE SET NULL,
  cite_key TEXT NOT NULL UNIQUE,
  article_number TEXT NOT NULL,
  article_title TEXT NOT NULL,
  full_text TEXT NOT NULL DEFAULT '',
  clauses_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  study_explanation TEXT NOT NULL DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'needs_verification'
    CHECK (verification_status IN ('verified', 'needs_verification', 'course_summary_only')),
  official_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. LIÊN KẾT ĐIỀU LUẬT – BÀI HỌC / ĐƠN VỊ KIẾN THỨC / CÂU HỎI (vnu_legal_references)
CREATE TABLE IF NOT EXISTS public.vnu_legal_references (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_article_id UUID NOT NULL REFERENCES public.vnu_legal_articles(id) ON DELETE CASCADE,
  theory_article_id UUID REFERENCES public.vnu_theory_articles(id) ON DELETE CASCADE,
  knowledge_unit_id UUID REFERENCES public.vnu_knowledge_units(id) ON DELETE CASCADE,
  question_id UUID REFERENCES public.vnu_questions(id) ON DELETE CASCADE,
  clause_ref TEXT NOT NULL DEFAULT '',
  citation_label TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. HIGHLIGHT ĐỀ CỬ CỦA BAN BIÊN TẬP (vnu_editorial_highlights)
CREATE TABLE IF NOT EXISTS public.vnu_editorial_highlights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  theory_article_id UUID NOT NULL REFERENCES public.vnu_theory_articles(id) ON DELETE CASCADE,
  knowledge_unit_id UUID REFERENCES public.vnu_knowledge_units(id) ON DELETE SET NULL,
  highlight_type TEXT NOT NULL DEFAULT 'focus'
    CHECK (highlight_type IN ('focus', 'trap', 'legal')),
  excerpt TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  evidence_label TEXT NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. MỨC ĐỘ NẮM VỮNG KIẾN THỨC CÁ NHÂN (vnu_user_mastery)
CREATE TABLE IF NOT EXISTS public.vnu_user_mastery (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.vnu_subjects(id) ON DELETE CASCADE,
  knowledge_unit_id UUID NOT NULL REFERENCES public.vnu_knowledge_units(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'not_started'
    CHECK (status IN ('not_started', 'read', 'untested', 'needs_review', 'mastered', 'due_review')),
  attempts_count INT NOT NULL DEFAULT 0,
  correct_count INT NOT NULL DEFAULT 0,
  streak INT NOT NULL DEFAULT 0,
  mastery_score INT NOT NULL DEFAULT 0,
  last_tested_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, knowledge_unit_id)
);

-- 14. HÀNG ĐỢI ÔN TẬP NGẮT QUÃNG SRS (vnu_review_queue)
CREATE TABLE IF NOT EXISTS public.vnu_review_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.vnu_subjects(id) ON DELETE CASCADE,
  knowledge_unit_id UUID REFERENCES public.vnu_knowledge_units(id) ON DELETE SET NULL,
  question_id UUID NOT NULL REFERENCES public.vnu_questions(id) ON DELETE CASCADE,
  interval_days INT NOT NULL DEFAULT 1,
  repetitions INT NOT NULL DEFAULT 0,
  ease_factor NUMERIC(4,2) NOT NULL DEFAULT 2.50,
  next_review_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, question_id)
);

-- INDEXES HIỆU NĂNG
CREATE INDEX IF NOT EXISTS idx_vnu_ku_subject_sort ON public.vnu_knowledge_units (subject_id, sort_order) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_vnu_tkm_theory ON public.vnu_theory_knowledge_mappings (theory_article_id);
CREATE INDEX IF NOT EXISTS idx_vnu_qkm_ku ON public.vnu_question_knowledge_mappings (knowledge_unit_id);
CREATE INDEX IF NOT EXISTS idx_vnu_legal_art_doc ON public.vnu_legal_articles (document_id);
CREATE INDEX IF NOT EXISTS idx_vnu_legal_ref_art ON public.vnu_legal_references (legal_article_id);
CREATE INDEX IF NOT EXISTS idx_vnu_legal_ref_theory ON public.vnu_legal_references (theory_article_id);
CREATE INDEX IF NOT EXISTS idx_vnu_eh_theory ON public.vnu_editorial_highlights (theory_article_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_vnu_mastery_user_subj ON public.vnu_user_mastery (user_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_vnu_review_queue_due ON public.vnu_review_queue (user_id, subject_id, next_review_at);

-- ROW LEVEL SECURITY (RLS)
ALTER TABLE public.vnu_knowledge_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_learning_objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_knowledge_source_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_theory_knowledge_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_question_knowledge_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_legal_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_legal_document_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_legal_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_legal_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_editorial_highlights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_user_mastery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vnu_review_queue ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS vnu_ku_public_read ON public.vnu_knowledge_units;
CREATE POLICY vnu_ku_public_read ON public.vnu_knowledge_units
  FOR SELECT USING (deleted_at IS NULL AND status = 'published');

DROP POLICY IF EXISTS vnu_lo_public_read ON public.vnu_learning_objectives;
CREATE POLICY vnu_lo_public_read ON public.vnu_learning_objectives
  FOR SELECT USING (true);

DROP POLICY IF EXISTS vnu_ksm_public_read ON public.vnu_knowledge_source_mappings;
CREATE POLICY vnu_ksm_public_read ON public.vnu_knowledge_source_mappings
  FOR SELECT USING (true);

DROP POLICY IF EXISTS vnu_tkm_public_read ON public.vnu_theory_knowledge_mappings;
CREATE POLICY vnu_tkm_public_read ON public.vnu_theory_knowledge_mappings
  FOR SELECT USING (true);

DROP POLICY IF EXISTS vnu_qkm_public_read ON public.vnu_question_knowledge_mappings;
CREATE POLICY vnu_qkm_public_read ON public.vnu_question_knowledge_mappings
  FOR SELECT USING (true);

DROP POLICY IF EXISTS vnu_legal_docs_public_read ON public.vnu_legal_documents;
CREATE POLICY vnu_legal_docs_public_read ON public.vnu_legal_documents
  FOR SELECT USING (status = 'published');

DROP POLICY IF EXISTS vnu_legal_vers_public_read ON public.vnu_legal_document_versions;
CREATE POLICY vnu_legal_vers_public_read ON public.vnu_legal_document_versions
  FOR SELECT USING (true);

DROP POLICY IF EXISTS vnu_legal_arts_public_read ON public.vnu_legal_articles;
CREATE POLICY vnu_legal_arts_public_read ON public.vnu_legal_articles
  FOR SELECT USING (true);

DROP POLICY IF EXISTS vnu_legal_refs_public_read ON public.vnu_legal_references;
CREATE POLICY vnu_legal_refs_public_read ON public.vnu_legal_references
  FOR SELECT USING (true);

DROP POLICY IF EXISTS vnu_eh_public_read ON public.vnu_editorial_highlights;
CREATE POLICY vnu_eh_public_read ON public.vnu_editorial_highlights
  FOR SELECT USING (true);

DROP POLICY IF EXISTS vnu_user_mastery_owner ON public.vnu_user_mastery;
CREATE POLICY vnu_user_mastery_owner ON public.vnu_user_mastery
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS vnu_review_queue_owner ON public.vnu_review_queue;
CREATE POLICY vnu_review_queue_owner ON public.vnu_review_queue
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
