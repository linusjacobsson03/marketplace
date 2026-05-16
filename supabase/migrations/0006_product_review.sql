-- =============================================================================
-- Produktgranskning: pending_review status + admin review note
-- =============================================================================

-- Lägg till pending_review i product_status enum
-- ALTER TYPE ... ADD VALUE kan inte köras i en transaktion, men Supabase hanterar det
ALTER TYPE public.product_status ADD VALUE IF NOT EXISTS 'pending_review';

-- Admin-anteckning till handlaren vid avslag
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS review_note TEXT;

-- Index för att snabbt hitta produkter som väntar granskning
-- Avoid unsafe same-transaction use of the new enum value by indexing on status + created_at
CREATE INDEX IF NOT EXISTS idx_products_pending_review
  ON public.products (status, created_at DESC);
