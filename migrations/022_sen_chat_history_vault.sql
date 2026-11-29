CREATE TABLE IF NOT EXISTS public.chat_history_vault (
  seq bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_id text NOT NULL,
  ciphertext text NOT NULL,
  iv text NOT NULL,
  UNIQUE (user_id, event_id)
);

CREATE INDEX IF NOT EXISTS chat_history_vault_user_seq ON public.chat_history_vault (user_id, seq);
ALTER TABLE public.chat_history_vault ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.chat_history_vault FROM anon, authenticated;
GRANT SELECT, INSERT ON public.chat_history_vault TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.chat_history_vault_seq_seq TO service_role;

CREATE TABLE IF NOT EXISTS public.chat_direct_signals (
  seq bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  call_id uuid NOT NULL,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  signal_id uuid NOT NULL,
  signal jsonb NOT NULL,
  UNIQUE (call_id, sender_id, signal_id)
);
CREATE INDEX IF NOT EXISTS chat_direct_signals_call_seq ON public.chat_direct_signals(call_id, seq);
ALTER TABLE public.chat_direct_signals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.chat_direct_signals FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.chat_direct_signals TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.chat_direct_signals_seq_seq TO service_role;

CREATE TABLE IF NOT EXISTS public.chat_typing_status (
  room_id uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  is_group boolean NOT NULL,
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (room_id, user_id, is_group)
);
ALTER TABLE public.chat_typing_status ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.chat_typing_status FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_typing_status TO service_role;
