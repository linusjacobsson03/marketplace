-- =============================================================================
-- Nordmark — extended product fields (pricing, shipping, tags, AI-ready)
-- =============================================================================

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS compare_at_price  integer,
  ADD COLUMN IF NOT EXISTS cost_per_item     integer,
  ADD COLUMN IF NOT EXISTS tags              text[]  NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS product_type      text,
  ADD COLUMN IF NOT EXISTS weight_grams      integer,
  ADD COLUMN IF NOT EXISTS country_of_origin text,
  ADD COLUMN IF NOT EXISTS requires_shipping boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS hs_code           text,
  ADD COLUMN IF NOT EXISTS package_length_cm numeric(6,1),
  ADD COLUMN IF NOT EXISTS package_width_cm  numeric(6,1),
  ADD COLUMN IF NOT EXISTS package_height_cm numeric(6,1),
  ADD COLUMN IF NOT EXISTS tax_included      boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS tax_category      text;

ALTER TABLE public.product_variants
  ADD COLUMN IF NOT EXISTS barcode text;
