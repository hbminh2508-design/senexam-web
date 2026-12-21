-- =========================================================================
-- MIGRATION 028: SENEXAM – VNU PORTAL (LMS SCHEMA, RLS, INDEXES, SOFT DELETE)
-- Safe & idempotent: uses IF NOT EXISTS, preserves all existing FEPN/VNU/SenExam tables.
-- =========================================================================

-- Helper function: checks exact verified @vnu.edu.vn email in JWT/auth
CREATE OR REPLACE FUNCTION public.is_verified_vnu_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u
    WHERE u.id = auth.uid()
      AND u.email_confirmed_at IS NOT NULL
      AND LOWER(SPLIT_PART(COALESCE(u.email, ''), '@', 2)) = 'vnu.edu.vn'
  ) OR EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND LOWER(COALESCE(p.role, '')) IN ('admin', 'super_admin', 'collab')
  );
$$;

-- 1. HỌC KỲ (portal_semesters)
CREATE TABLE IF NOT EXISTS public.portal_semesters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  academic_year TEXT NOT NULL DEFAULT '2025-2026',
  term_number INT NOT NULL DEFAULT 1,
  starts_at DATE,
  ends_at DATE,
  is_active BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. PHÂN QUYỀN PORTAL ADMIN (portal_admin_roles)
CREATE TABLE IF NOT EXISTS public.portal_admin_roles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'editor', 'admin', 'super_admin')),
  course_scope UUID[] NOT NULL DEFAULT '{}'::uuid[],
  granted_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helper function: checks explicit Portal admin roles (email @vnu.edu.vn never grants admin)
-- Defined after portal_admin_roles so PostgreSQL validates the table reference cleanly.
CREATE OR REPLACE FUNCTION public.is_portal_admin(min_role TEXT DEFAULT 'editor')
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND LOWER(COALESCE(p.role, '')) IN ('admin', 'super_admin', 'collab')
  ) OR EXISTS (
    SELECT 1
    FROM public.portal_admin_roles r
    WHERE r.user_id = auth.uid()
      AND (
        (min_role = 'editor' AND r.role IN ('editor', 'admin', 'super_admin')) OR
        (min_role = 'admin' AND r.role IN ('admin', 'super_admin')) OR
        (min_role = 'super_admin' AND r.role = 'super_admin')
      )
  );
$$;

-- 3. MÔN HỌC (portal_courses)
CREATE TABLE IF NOT EXISTS public.portal_courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  short_title TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT 'ĐHQGHN',
  faculty TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  syllabus_md TEXT NOT NULL DEFAULT '',
  semester_id UUID REFERENCES public.portal_semesters(id) ON DELETE SET NULL,
  semester_label TEXT NOT NULL DEFAULT 'HK1',
  academic_year TEXT NOT NULL DEFAULT '2025-2026',
  credits INT NOT NULL DEFAULT 3,
  color_hex TEXT NOT NULL DEFAULT '#166534',
  cover_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived', 'hidden')),
  allow_self_enroll BOOLEAN NOT NULL DEFAULT true,
  source_table TEXT, -- e.g. 'fepn_subjects' | 'vnu_subjects' for idempotent migration mapping
  source_id TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.portal_courses ADD COLUMN IF NOT EXISTS source_table TEXT;
ALTER TABLE public.portal_courses ADD COLUMN IF NOT EXISTS source_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_portal_courses_source_unique
  ON public.portal_courses(source_table, source_id)
  WHERE source_table IS NOT NULL AND source_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_portal_courses_status ON public.portal_courses(status) WHERE deleted_at IS NULL;

-- 4. ĐĂNG KÝ / TÙY CHỈNH MÔN HỌC CỦA SINH VIÊN (portal_enrollments)
CREATE TABLE IF NOT EXISTS public.portal_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.portal_courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'ta', 'instructor')),
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  is_hidden BOOLEAN NOT NULL DEFAULT false,
  custom_color TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'dropped')),
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, user_id)
);

-- 5. CHƯƠNG / HỌC PHẦN (portal_modules)
CREATE TABLE IF NOT EXISTS public.portal_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.portal_courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'hidden')),
  unlock_at TIMESTAMPTZ,
  prerequisite_module_id UUID REFERENCES public.portal_modules(id) ON DELETE SET NULL,
  source_table TEXT,
  source_id TEXT,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_portal_modules_course ON public.portal_modules(course_id, sort_order) WHERE deleted_at IS NULL;
ALTER TABLE public.portal_modules ADD COLUMN IF NOT EXISTS source_table TEXT;
ALTER TABLE public.portal_modules ADD COLUMN IF NOT EXISTS source_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_portal_modules_source_unique
  ON public.portal_modules(source_table, source_id)
  WHERE source_table IS NOT NULL AND source_id IS NOT NULL;

-- 6. MỤC NỘI DUNG TRONG CHƯƠNG (portal_module_items)
CREATE TABLE IF NOT EXISTS public.portal_module_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.portal_courses(id) ON DELETE CASCADE,
  module_id UUID NOT NULL REFERENCES public.portal_modules(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  item_type TEXT NOT NULL CHECK (item_type IN (
    'text', 'theory', 'pdf', 'slide', 'doc', 'image', 'video',
    'link', 'assignment', 'quiz', 'exam', 'question_bank', 'drive', 'senread'
  )),
  content_md TEXT NOT NULL DEFAULT '',
  external_url TEXT NOT NULL DEFAULT '',
  linked_entity_type TEXT, -- 'vnu_theory_articles' | 'exams' | 'fepn_materials' | 'portal_files'
  linked_entity_id TEXT,
  due_at TIMESTAMPTZ,
  sort_order INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'hidden')),
  is_new BOOLEAN NOT NULL DEFAULT false,
  source_table TEXT,
  source_id TEXT,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_portal_module_items_module ON public.portal_module_items(module_id, sort_order) WHERE deleted_at IS NULL;
ALTER TABLE public.portal_module_items ADD COLUMN IF NOT EXISTS source_table TEXT;
ALTER TABLE public.portal_module_items ADD COLUMN IF NOT EXISTS source_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_portal_module_items_source_unique
  ON public.portal_module_items(source_table, source_id)
  WHERE source_table IS NOT NULL AND source_id IS NOT NULL;

-- 7. THÔNG BÁO (portal_announcements)
CREATE TABLE IF NOT EXISTS public.portal_announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES public.portal_courses(id) ON DELETE CASCADE, -- NULL = global announcement
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  publish_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'scheduled', 'published', 'archived')),
  author_id UUID,
  author_name TEXT NOT NULL DEFAULT 'Ban quản trị',
  read_by UUID[] NOT NULL DEFAULT '{}'::uuid[],
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. BÀI TẬP (portal_assignments)
CREATE TABLE IF NOT EXISTS public.portal_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.portal_courses(id) ON DELETE CASCADE,
  module_id UUID REFERENCES public.portal_modules(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description_md TEXT NOT NULL DEFAULT '',
  max_score NUMERIC(6,2) NOT NULL DEFAULT 10,
  due_at TIMESTAMPTZ,
  linked_exam_id UUID,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'hidden', 'archived')),
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. THƯ MỤC & TẬP TIN MÔN HỌC (portal_folders, portal_files)
CREATE TABLE IF NOT EXISTS public.portal_folders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.portal_courses(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.portal_folders(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_hidden BOOLEAN NOT NULL DEFAULT false,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.portal_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.portal_courses(id) ON DELETE CASCADE,
  folder_id UUID REFERENCES public.portal_folders(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  file_type TEXT NOT NULL DEFAULT 'pdf',
  mime_type TEXT NOT NULL DEFAULT '',
  size_bytes BIGINT NOT NULL DEFAULT 0,
  storage_path TEXT NOT NULL DEFAULT '',
  external_url TEXT NOT NULL DEFAULT '',
  source_table TEXT, -- e.g. 'fepn_materials'
  source_id TEXT,
  is_hidden BOOLEAN NOT NULL DEFAULT false,
  uploaded_by UUID,
  uploader_name TEXT NOT NULL DEFAULT '',
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.portal_files ADD COLUMN IF NOT EXISTS source_table TEXT;
ALTER TABLE public.portal_files ADD COLUMN IF NOT EXISTS source_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_portal_files_source_unique
  ON public.portal_files(source_table, source_id)
  WHERE source_table IS NOT NULL AND source_id IS NOT NULL;

-- 10. TRỌNG SỐ & NHÓM ĐÁNH GIÁ ĐIỂM (portal_grade_categories)
CREATE TABLE IF NOT EXISTS public.portal_grade_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.portal_courses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  weight NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (weight >= 0 AND weight <= 100),
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. LIÊN KẾT ĐỀ THI / QUIZ SENEXAM (portal_quiz_links)
CREATE TABLE IF NOT EXISTS public.portal_quiz_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.portal_courses(id) ON DELETE CASCADE,
  module_id UUID REFERENCES public.portal_modules(id) ON DELETE SET NULL,
  grade_category_id UUID REFERENCES public.portal_grade_categories(id) ON DELETE SET NULL,
  exam_id UUID, -- references public.exams(id) logically without breaking old schemas
  title TEXT NOT NULL,
  quiz_type TEXT NOT NULL DEFAULT 'practice' CHECK (quiz_type IN ('practice', 'quiz', 'midterm', 'final')),
  due_at TIMESTAMPTZ,
  opens_at TIMESTAMPTZ,
  closes_at TIMESTAMPTZ,
  max_score NUMERIC(6,2) NOT NULL DEFAULT 10,
  sort_order INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'hidden')),
  source_table TEXT,
  source_id TEXT,
  external_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.portal_quiz_links ADD COLUMN IF NOT EXISTS source_table TEXT;
ALTER TABLE public.portal_quiz_links ADD COLUMN IF NOT EXISTS source_id TEXT;
ALTER TABLE public.portal_quiz_links ADD COLUMN IF NOT EXISTS external_url TEXT NOT NULL DEFAULT '';
CREATE UNIQUE INDEX IF NOT EXISTS idx_portal_quiz_links_source_unique
  ON public.portal_quiz_links(source_table, source_id)
  WHERE source_table IS NOT NULL AND source_id IS NOT NULL;

-- 12. THẢO LUẬN (portal_discussions)
CREATE TABLE IF NOT EXISTS public.portal_discussions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.portal_courses(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.portal_discussions(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  author_id UUID NOT NULL,
  author_name TEXT NOT NULL DEFAULT 'Sinh viên',
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. TIẾN ĐỘ HỌC TẬP (portal_progress)
CREATE TABLE IF NOT EXISTS public.portal_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  course_id UUID NOT NULL REFERENCES public.portal_courses(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.portal_module_items(id) ON DELETE CASCADE,
  is_completed BOOLEAN NOT NULL DEFAULT true,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, item_id)
);

-- 14. LỊCH HỌC & LỊCH THI (portal_events)
CREATE TABLE IF NOT EXISTS public.portal_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES public.portal_courses(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  event_type TEXT NOT NULL DEFAULT 'class' CHECK (event_type IN ('class', 'exam', 'assignment', 'fepn', 'other')),
  description TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  color_hex TEXT NOT NULL DEFAULT '#166534',
  link_url TEXT NOT NULL DEFAULT '',
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. CẤU HÌNH TÍNH NĂNG & TIỆN ÍCH FEPN (portal_feature_settings)
CREATE TABLE IF NOT EXISTS public.portal_feature_settings (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. NHẬT KÝ MIGRATION & HOẠT ĐỘNG (portal_migration_logs)
CREATE TABLE IF NOT EXISTS public.portal_migration_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID,
  actor_email TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  source_type TEXT NOT NULL DEFAULT '',
  source_id TEXT NOT NULL DEFAULT '',
  target_id TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'completed',
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================================
-- ROW LEVEL SECURITY (RLS)
-- =========================================================================
ALTER TABLE public.portal_semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_module_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_grade_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_quiz_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_discussions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_feature_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_migration_logs ENABLE ROW LEVEL SECURITY;

-- Read policies for verified @vnu.edu.vn users
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'portal_semesters', 'portal_courses', 'portal_modules', 'portal_module_items',
    'portal_announcements', 'portal_assignments', 'portal_folders', 'portal_files',
    'portal_grade_categories', 'portal_quiz_links', 'portal_discussions', 'portal_events',
    'portal_feature_settings'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', tbl || '_vnu_select', tbl);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT USING (public.is_verified_vnu_user() OR public.is_portal_admin(''editor''))',
      tbl || '_vnu_select', tbl
    );
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', tbl || '_admin_all', tbl);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL USING (public.is_portal_admin(''editor'')) WITH CHECK (public.is_portal_admin(''editor''))',
      tbl || '_admin_all', tbl
    );
  END LOOP;
END $$;

-- Personal data policies: own rows only (or admin)
DROP POLICY IF EXISTS portal_enrollments_own ON public.portal_enrollments;
CREATE POLICY portal_enrollments_own ON public.portal_enrollments
  FOR ALL USING (user_id = auth.uid() OR public.is_portal_admin('admin'))
  WITH CHECK (user_id = auth.uid() OR public.is_portal_admin('admin'));

DROP POLICY IF EXISTS portal_progress_own ON public.portal_progress;
CREATE POLICY portal_progress_own ON public.portal_progress
  FOR ALL USING (user_id = auth.uid() OR public.is_portal_admin('admin'))
  WITH CHECK (user_id = auth.uid() OR public.is_portal_admin('admin'));

DROP POLICY IF EXISTS portal_discussions_insert_vnu ON public.portal_discussions;
CREATE POLICY portal_discussions_insert_vnu ON public.portal_discussions
  FOR INSERT WITH CHECK (author_id = auth.uid() AND public.is_verified_vnu_user());

DROP POLICY IF EXISTS portal_admin_roles_super ON public.portal_admin_roles;
CREATE POLICY portal_admin_roles_super ON public.portal_admin_roles
  FOR ALL USING (public.is_portal_admin('super_admin'))
  WITH CHECK (public.is_portal_admin('super_admin'));

DROP POLICY IF EXISTS portal_admin_roles_self_read ON public.portal_admin_roles;
CREATE POLICY portal_admin_roles_self_read ON public.portal_admin_roles
  FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS portal_migration_logs_admin ON public.portal_migration_logs;
CREATE POLICY portal_migration_logs_admin ON public.portal_migration_logs
  FOR ALL USING (public.is_portal_admin('admin'))
  WITH CHECK (public.is_portal_admin('admin'));

-- =========================================================================
-- SEED: GRANT ALL EXISTING SENEXAM ADMINS ACCESS TO VNU PORTAL
-- =========================================================================
INSERT INTO public.portal_admin_roles (user_id, role)
SELECT
  p.id,
  CASE
    WHEN LOWER(COALESCE(p.role, '')) IN ('admin', 'super_admin') THEN 'super_admin'
    ELSE 'admin'
  END
FROM public.profiles p
WHERE LOWER(COALESCE(p.role, '')) IN ('admin', 'super_admin', 'collab')
ON CONFLICT (user_id) DO NOTHING;
