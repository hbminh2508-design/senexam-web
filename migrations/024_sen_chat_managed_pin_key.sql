ALTER TABLE public.chat_history_pin
  ADD COLUMN key_source text NOT NULL DEFAULT 'environment'
  CHECK (key_source IN ('environment', 'managed'));

CREATE TABLE public.sen_chat_managed_pin_key (
  singleton boolean PRIMARY KEY CHECK (singleton),
  secret text NOT NULL
);
ALTER TABLE public.sen_chat_managed_pin_key ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sen_chat_managed_pin_key FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.sen_chat_managed_pin_key TO service_role;
INSERT INTO public.sen_chat_managed_pin_key (singleton, secret)
VALUES (true, encode(extensions.gen_random_bytes(32), 'hex'));
