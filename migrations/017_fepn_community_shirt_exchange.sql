-- ==============================================================================
-- MIGRATION 017: MODULE CỘNG ĐỒNG FEP&N — TRAO ĐỔI SIZE ÁO
-- Bảng:
--   1. community_shirt_exchanges (nguyện vọng đổi size áo)
--   2. community_exchange_contacts (thông tin liên hệ tách biệt & bảo vệ)
--   3. community_moderation_logs (nhật ký ẩn/hiện kiểm duyệt của admin)
--   4. community_notifications (thông báo ghép nguyện vọng có dedupe key)
-- RLS nghiêm ngặt, trigger bảo vệ cột, index tối ưu và RPC nguyên tử.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. BẢNG COMMUNITY_SHIRT_EXCHANGES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.community_shirt_exchanges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  current_size TEXT NOT NULL CHECK (current_size IN ('XS', 'S', 'M', 'L', 'XL', '2XL', '3XL')),
  desired_size TEXT NOT NULL CHECK (desired_size IN ('XS', 'S', 'M', 'L', 'XL', '2XL', '3XL')),
  note TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
  is_hidden BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  CONSTRAINT chk_shirt_sizes_different CHECK (current_size <> desired_size)
);

-- Ngăn một tài khoản tạo nhiều nguyện vọng đang hoạt động (active) trùng lặp
CREATE UNIQUE INDEX IF NOT EXISTS uq_community_active_shirt_exchange
  ON public.community_shirt_exchanges(user_id)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_community_shirt_exchanges_lookup
  ON public.community_shirt_exchanges(status, is_hidden, current_size, desired_size, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_community_shirt_exchanges_user
  ON public.community_shirt_exchanges(user_id, created_at DESC);

-- ------------------------------------------------------------------------------
-- 2. BẢNG COMMUNITY_EXCHANGE_CONTACTS (TÁCH RIÊNG THÔNG TIN LIÊN HỆ)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.community_exchange_contacts (
  exchange_id UUID PRIMARY KEY REFERENCES public.community_shirt_exchanges(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  class_name TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  consent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 3. BẢNG COMMUNITY_MODERATION_LOGS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.community_moderation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_key TEXT NOT NULL DEFAULT 'shirt-exchange',
  post_id UUID NOT NULL,
  admin_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('hide', 'unhide')),
  reason TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_community_moderation_logs_post
  ON public.community_moderation_logs(module_key, post_id, created_at DESC);

-- ------------------------------------------------------------------------------
-- 4. BẢNG COMMUNITY_NOTIFICATIONS (CHỐNG TRÙNG LẶP GHÉP NGUYỆN VỌNG)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.community_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  module_key TEXT NOT NULL DEFAULT 'shirt-exchange',
  type TEXT NOT NULL DEFAULT 'smart_match',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  exchange_id UUID REFERENCES public.community_shirt_exchanges(id) ON DELETE CASCADE,
  matched_exchange_id UUID REFERENCES public.community_shirt_exchanges(id) ON DELETE CASCADE,
  dedupe_key TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_community_notification_dedupe UNIQUE (user_id, dedupe_key)
);

CREATE INDEX IF NOT EXISTS idx_community_notifications_user
  ON public.community_notifications(user_id, is_read, created_at DESC);

-- ------------------------------------------------------------------------------
-- 5. TRIGGER TỰ ĐỘNG CẬP NHẬT UPDATED_AT & BẢO VỆ CỘT THEO VAI TRÒ
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.touch_community_shirt_exchange_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_community_shirt_exchanges_updated_at ON public.community_shirt_exchanges;
CREATE TRIGGER trg_community_shirt_exchanges_updated_at
  BEFORE UPDATE ON public.community_shirt_exchanges
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_community_shirt_exchange_updated_at();

-- Ngăn người dùng thường tự sửa is_hidden qua PostgREST trực tiếp
CREATE OR REPLACE FUNCTION public.enforce_community_shirt_exchange_column_guards()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_role TEXT;
BEGIN
  -- Bỏ qua nếu thao tác từ service_role (auth.uid() IS NULL)
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT role INTO v_caller_role FROM public.profiles WHERE id = auth.uid();

  IF v_caller_role IN ('admin', 'collab') AND auth.uid() <> OLD.user_id THEN
    -- Admin chỉ được thay đổi is_hidden, tuyệt đối không sửa nội dung nghiệp vụ của người dùng
    IF NEW.current_size IS DISTINCT FROM OLD.current_size
      OR NEW.desired_size IS DISTINCT FROM OLD.desired_size
      OR NEW.note IS DISTINCT FROM OLD.note
      OR NEW.status IS DISTINCT FROM OLD.status
      OR NEW.completed_at IS DISTINCT FROM OLD.completed_at
      OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Quản trị viên không được phép chỉnh sửa nội dung hoặc trạng thái hoàn thành thay người dùng';
    END IF;
  ELSE
    -- Người dùng không được tự thay đổi is_hidden
    IF NEW.is_hidden IS DISTINCT FROM OLD.is_hidden THEN
      RAISE EXCEPTION 'Không có quyền thay đổi trạng thái kiểm duyệt';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_community_shirt_exchange_guards ON public.community_shirt_exchanges;
CREATE TRIGGER trg_community_shirt_exchange_guards
  BEFORE UPDATE ON public.community_shirt_exchanges
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_community_shirt_exchange_column_guards();

-- ------------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS)
-- ------------------------------------------------------------------------------
ALTER TABLE public.community_shirt_exchanges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_exchange_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_moderation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_notifications ENABLE ROW LEVEL SECURITY;

-- community_shirt_exchanges:
-- Người dùng đã đăng nhập xem được bài active & !is_hidden, hoặc bài của chính mình, hoặc admin xem để kiểm duyệt
DROP POLICY IF EXISTS "community_exchanges_select" ON public.community_shirt_exchanges;
CREATE POLICY "community_exchanges_select" ON public.community_shirt_exchanges
  FOR SELECT TO authenticated
  USING (
    (status = 'active' AND is_hidden = false)
    OR user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('admin', 'collab')
    )
  );

DROP POLICY IF EXISTS "community_exchanges_insert_own" ON public.community_shirt_exchanges;
CREATE POLICY "community_exchanges_insert_own" ON public.community_shirt_exchanges
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND is_hidden = false);

DROP POLICY IF EXISTS "community_exchanges_update_own" ON public.community_shirt_exchanges;
CREATE POLICY "community_exchanges_update_own" ON public.community_shirt_exchanges
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Không cấp DELETE policy cho client (Admin không được xóa vĩnh viễn)

-- community_exchange_contacts:
-- Chỉ chủ sở hữu bài đăng được SELECT/INSERT/UPDATE trực tiếp; người khác chỉ truy xuất qua API/RPC kiểm soát
DROP POLICY IF EXISTS "community_contacts_select_own" ON public.community_exchange_contacts;
CREATE POLICY "community_contacts_select_own" ON public.community_exchange_contacts
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.community_shirt_exchanges e
      WHERE e.id = community_exchange_contacts.exchange_id
        AND e.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "community_contacts_insert_own" ON public.community_exchange_contacts;
CREATE POLICY "community_contacts_insert_own" ON public.community_exchange_contacts
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.community_shirt_exchanges e
      WHERE e.id = community_exchange_contacts.exchange_id
        AND e.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "community_contacts_update_own" ON public.community_exchange_contacts;
CREATE POLICY "community_contacts_update_own" ON public.community_exchange_contacts
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.community_shirt_exchanges e
      WHERE e.id = community_exchange_contacts.exchange_id
        AND e.user_id = auth.uid()
    )
  );

-- community_moderation_logs: Chỉ admin đọc được
DROP POLICY IF EXISTS "community_mod_logs_admin_select" ON public.community_moderation_logs;
CREATE POLICY "community_mod_logs_admin_select" ON public.community_moderation_logs
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('admin', 'collab')
    )
  );

-- community_notifications: Chỉ người nhận đọc & đánh dấu đã đọc
DROP POLICY IF EXISTS "community_notifications_select_own" ON public.community_notifications;
CREATE POLICY "community_notifications_select_own" ON public.community_notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "community_notifications_update_own" ON public.community_notifications;
CREATE POLICY "community_notifications_update_own" ON public.community_notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ------------------------------------------------------------------------------
-- 7. RPC NGUYÊN TỬ: TẠO NGUYỆN VỌNG + THÔNG TIN LIÊN HỆ TRONG CÙNG TRANSACTION
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_shirt_exchange_with_contact(
  p_current_size TEXT,
  p_desired_size TEXT,
  p_note TEXT,
  p_full_name TEXT,
  p_class_name TEXT,
  p_phone_number TEXT,
  p_caller_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID;
  v_exchange_id UUID;
BEGIN
  v_uid := COALESCE(auth.uid(), p_caller_id);
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Chưa đăng nhập');
  END IF;

  IF auth.uid() IS NOT NULL AND p_caller_id IS NOT NULL AND auth.uid() <> p_caller_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'Không có quyền thực thi');
  END IF;

  INSERT INTO public.community_shirt_exchanges (user_id, current_size, desired_size, note, status, is_hidden)
  VALUES (v_uid, p_current_size, p_desired_size, COALESCE(p_note, ''), 'active', false)
  RETURNING id INTO v_exchange_id;

  INSERT INTO public.community_exchange_contacts (exchange_id, full_name, class_name, phone_number, consent_at)
  VALUES (v_exchange_id, p_full_name, p_class_name, p_phone_number, NOW());

  RETURN jsonb_build_object('success', true, 'id', v_exchange_id);
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('success', false, 'error', 'Bạn đã có một nguyện vọng đổi áo đang hoạt động. Vui lòng cập nhật hoặc hủy nguyện vọng cũ trước khi đăng mới.');
END;
$$;
