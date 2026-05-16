-- =============================================================================
-- Nordmark — category cross-links + Men Grooming section
-- =============================================================================

-- Cross-links table: stores related category pairs.
-- Queried bidirectionally in the app (A→B also surfaces B on A's page).
CREATE TABLE IF NOT EXISTS public.category_cross_links (
  source_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  target_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  PRIMARY KEY (source_id, target_id),
  CHECK (source_id <> target_id)
);

CREATE INDEX IF NOT EXISTS idx_cross_links_source ON public.category_cross_links(source_id);
CREATE INDEX IF NOT EXISTS idx_cross_links_target ON public.category_cross_links(target_id);

-- =============================================================================
-- Men → Grooming & Care (5th section under Men)
-- =============================================================================
DO $$
DECLARE
  men_id          uuid;
  men_grooming_id uuid := gen_random_uuid();
BEGIN
  SELECT id INTO men_id FROM public.categories WHERE slug = 'men';
  IF men_id IS NOT NULL THEN
    INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
      (men_grooming_id,   men_id,          'men-grooming',           'Grooming & Care', 4),
      (gen_random_uuid(), men_grooming_id, 'men-grooming-face',      'Face Care',       0),
      (gen_random_uuid(), men_grooming_id, 'men-grooming-shaving',   'Shaving',         1),
      (gen_random_uuid(), men_grooming_id, 'men-grooming-hair',      'Hair & Beard',    2),
      (gen_random_uuid(), men_grooming_id, 'men-grooming-body',      'Body Care',       3),
      (gen_random_uuid(), men_grooming_id, 'men-grooming-fragrance', 'Fragrance',       4)
    ON CONFLICT (slug) DO NOTHING;
  END IF;
END $$;

-- =============================================================================
-- Seed cross-links — one row per pair, queried bidirectionally in app
-- =============================================================================
INSERT INTO public.category_cross_links (source_id, target_id)
SELECT a.id, b.id
FROM public.categories a
JOIN public.categories b ON b.slug = CASE a.slug
  WHEN 'men-swimwear'         THEN 'men-trousers'
  WHEN 'women-swimwear'       THEN 'women-trousers'
  WHEN 'men-suits'            THEN 'men-ties'
  WHEN 'men-activewear'       THEN 'men-shoes-sneakers'
  WHEN 'women-activewear'     THEN 'women-shoes-sneakers'
  WHEN 'women-leggings'       THEN 'women-sports-bras'
  WHEN 'women-dresses'        THEN 'women-shoes-heels'
  WHEN 'men-grooming'         THEN 'men-accessories'
  WHEN 'home-bed-linen'       THEN 'home-blankets'
  WHEN 'home-towels'          THEN 'home-bath-textiles'
  WHEN 'kids-boys-outerwear'  THEN 'kids-boys-shoes'
  WHEN 'kids-girls-outerwear' THEN 'kids-girls-shoes'
  ELSE NULL
END
WHERE b.slug IS NOT NULL
ON CONFLICT DO NOTHING;

-- Additional pairs not covered by simple CASE (multiple targets per source)
INSERT INTO public.category_cross_links (source_id, target_id)
SELECT a.id, b.id FROM public.categories a, public.categories b
WHERE (a.slug, b.slug) IN (
  ('men-suits',       'men-shoes-dress'),
  ('men-suits',       'men-cufflinks'),
  ('women-dresses',   'women-jewellery'),
  ('men-grooming',    'beauty-skincare'),
  ('home-bed-linen',  'home-pillows')
)
ON CONFLICT DO NOTHING;
