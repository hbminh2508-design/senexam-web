-- =========================================================================
-- MIGRATION 019: FEPN COMMUNITY — CHO PHÉP ĐĂNG LẠI NẾU ĐÃ HỦY NGUYỆN VỌNG TRƯỚC
-- =========================================================================

CREATE OR REPLACE FUNCTION public.enforce_single_shirt_exchange_per_user()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.community_shirt_exchanges
    WHERE user_id = NEW.user_id
      AND status IN ('active', 'completed')
  ) THEN
    RAISE EXCEPTION 'Bạn đã có nguyện vọng đang hoạt động hoặc đã hoàn thành trao đổi trên hệ thống.'
      USING ERRCODE = '23505';
  END IF;
  RETURN NEW;
END;
$$;
