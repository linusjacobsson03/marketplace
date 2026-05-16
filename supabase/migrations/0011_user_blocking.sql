-- =============================================================================
-- Nordmark — user blocking / suspension
-- =============================================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS blocked        boolean    NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS blocked_at     timestamptz,
  ADD COLUMN IF NOT EXISTS blocked_reason text;
