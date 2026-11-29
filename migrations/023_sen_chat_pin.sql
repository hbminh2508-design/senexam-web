CREATE TABLE public.chat_history_pin (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  wrapped_secret text NOT NULL,
  history jsonb NOT NULL,
  revision uuid NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  blocked_until timestamptz
);
ALTER TABLE public.chat_history_pin ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.chat_history_pin FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.chat_history_pin TO service_role;

CREATE TABLE public.sen_password_history (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  password_hash text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX ON public.sen_password_history (user_id, recorded_at DESC);
ALTER TABLE public.sen_password_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sen_password_history FROM anon, authenticated;

CREATE FUNCTION public.sen_password_reuse(target uuid, candidate text)
RETURNS timestamptz LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  SELECT changed_at FROM (
    SELECT encrypted_password AS hash,
      COALESCE((raw_app_meta_data->>'sen_password_changed_at')::timestamptz, created_at) AS changed_at
    FROM auth.users WHERE id = target
    UNION ALL
    SELECT password_hash, recorded_at FROM (
      SELECT password_hash, recorded_at FROM public.sen_password_history
      WHERE user_id = target ORDER BY recorded_at DESC LIMIT 4
    ) recent
  ) hashes
  WHERE CASE WHEN hash LIKE '$2%' THEN extensions.crypt(candidate, hash) = hash ELSE false END
  ORDER BY changed_at DESC LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.sen_password_reuse(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sen_password_reuse(uuid, text) TO service_role;

CREATE FUNCTION public.sen_record_password_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF OLD.encrypted_password LIKE '$2%' AND NEW.encrypted_password IS DISTINCT FROM OLD.encrypted_password THEN
    DELETE FROM public.sen_password_history WHERE user_id = OLD.id AND recorded_at <
      (SELECT recorded_at FROM public.sen_password_history WHERE user_id = OLD.id ORDER BY recorded_at DESC OFFSET 2 LIMIT 1);
    INSERT INTO public.sen_password_history (user_id, password_hash, recorded_at)
      VALUES (OLD.id, OLD.encrypted_password, COALESCE(
        (OLD.raw_app_meta_data->>'sen_password_changed_at')::timestamptz, OLD.created_at));
    NEW.raw_app_meta_data := COALESCE(NEW.raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object('sen_password_changed_at', clock_timestamp());
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER sen_record_password_change BEFORE UPDATE OF encrypted_password ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.sen_record_password_change();
