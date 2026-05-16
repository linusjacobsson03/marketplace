-- Platform integrations (Shopify, WooCommerce)
CREATE TABLE IF NOT EXISTS public.merchant_integrations (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id    uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  platform       text NOT NULL,         -- 'shopify' | 'woocommerce'
  shop_url       text NOT NULL,         -- mystore.myshopify.com OR https://mystore.com
  access_token   text,                  -- Shopify permanent token OR base64(key:secret) for WooCommerce
  status         text NOT NULL DEFAULT 'connected',  -- 'connected'|'syncing'|'error'
  last_synced_at timestamptz,
  product_count  int DEFAULT 0,
  error_message  text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE(merchant_id, platform)
);

-- Platform product/variant IDs stored for bidirectional sync
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS integration_id      uuid REFERENCES public.merchant_integrations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS platform_product_id text;

ALTER TABLE public.product_variants
  ADD COLUMN IF NOT EXISTS platform_variant_id        text,
  ADD COLUMN IF NOT EXISTS platform_inventory_item_id text;
