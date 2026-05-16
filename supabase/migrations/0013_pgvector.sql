-- Enable pgvector extension for image similarity search
CREATE EXTENSION IF NOT EXISTS vector;

-- Add image embedding column to products (CLIP clip-vit-base-patch32 = 512 dims)
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS image_embedding vector(512);

-- IVFFlat index for fast approximate nearest-neighbour search
-- Lists=100 is a good default for up to ~1M rows
CREATE INDEX IF NOT EXISTS products_embedding_idx
  ON public.products
  USING ivfflat (image_embedding vector_cosine_ops)
  WITH (lists = 100);

-- Function: find visually similar active products ordered by cosine similarity
CREATE OR REPLACE FUNCTION match_products(
  query_embedding vector(512),
  match_count     int DEFAULT 20
)
RETURNS TABLE (
  id         uuid,
  slug       text,
  title      text,
  base_price int,
  currency   text,
  image_url  text,
  similarity float
)
LANGUAGE sql
STABLE
AS $$
  SELECT
    p.id,
    p.slug,
    p.title,
    p.base_price,
    p.currency,
    (SELECT pi.url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order LIMIT 1) AS image_url,
    1 - (p.image_embedding <=> query_embedding) AS similarity
  FROM public.products p
  WHERE p.status = 'active'
    AND p.image_embedding IS NOT NULL
  ORDER BY p.image_embedding <=> query_embedding
  LIMIT match_count;
$$;
