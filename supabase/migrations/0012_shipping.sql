-- Structured sender address on merchants (contact_address is freetext, unusable for APIs)
ALTER TABLE public.merchants
  ADD COLUMN IF NOT EXISTS sender_name         text,
  ADD COLUMN IF NOT EXISTS sender_street       text,
  ADD COLUMN IF NOT EXISTS sender_postal_code  text,
  ADD COLUMN IF NOT EXISTS sender_city         text,
  ADD COLUMN IF NOT EXISTS sender_country      text DEFAULT 'SE';

-- Shipping labels table
CREATE TABLE IF NOT EXISTS public.shipping_labels (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id           uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  carrier            text NOT NULL,
  tracking_number    text,
  weight_grams       int NOT NULL,
  package_length_cm  numeric(6,1),
  package_width_cm   numeric(6,1),
  package_height_cm  numeric(6,1),
  label_html         text,
  label_pdf_base64   text,
  demo_mode          boolean NOT NULL DEFAULT true,
  created_at         timestamptz NOT NULL DEFAULT now()
);

-- Add tracking info to orders
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS tracking_number text,
  ADD COLUMN IF NOT EXISTS carrier         text,
  ADD COLUMN IF NOT EXISTS label_id        uuid REFERENCES public.shipping_labels(id);
