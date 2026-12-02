-- =========================================================================
-- MIGRATION 018: FEPN COMMUNITY — 1 TÀI KHOẢN CHỈ ĐĂNG TIN MỘT LẦN DUY NHẤT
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
  ) THEN
    RAISE EXCEPTION 'Mỗi tài khoản chỉ được đăng tin đổi áo một lần duy nhất trên hệ thống.'
      USING ERRCODE = '23505';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_single_shirt_exchange_per_user
  ON public.community_shirt_exchanges;

CREATE TRIGGER trg_enforce_single_shirt_exchange_per_user
  BEFORE INSERT ON public.community_shirt_exchanges
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_single_shirt_exchange_per_user();
