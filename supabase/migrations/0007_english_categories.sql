-- =============================================================================
-- Nordmark — replace Swedish categories with full English taxonomy (5 roots,
-- 4 levels deep). products.category_id has ON DELETE SET NULL so existing
-- products are preserved with category_id = NULL after the DELETE.
-- =============================================================================

DO $$
DECLARE
  -- Roots
  women_id  uuid := gen_random_uuid();
  men_id    uuid := gen_random_uuid();
  kids_id   uuid := gen_random_uuid();
  home_id   uuid := gen_random_uuid();
  beauty_id uuid := gen_random_uuid();

  -- Women level-1 sections
  women_clothing_id    uuid := gen_random_uuid();
  women_shoes_id       uuid := gen_random_uuid();
  women_bags_id        uuid := gen_random_uuid();
  women_accessories_id uuid := gen_random_uuid();

  -- Women level-2 parent
  women_activewear_id uuid := gen_random_uuid();

  -- Men level-1 sections
  men_clothing_id    uuid := gen_random_uuid();
  men_shoes_id       uuid := gen_random_uuid();
  men_bags_id        uuid := gen_random_uuid();
  men_accessories_id uuid := gen_random_uuid();

  -- Men level-2 parent
  men_activewear_id uuid := gen_random_uuid();

  -- Kids level-1 sections
  kids_baby_id  uuid := gen_random_uuid();
  kids_girls_id uuid := gen_random_uuid();
  kids_boys_id  uuid := gen_random_uuid();
  kids_teens_id uuid := gen_random_uuid();

  -- Kids level-2 parents
  kids_teens_girls_id uuid := gen_random_uuid();
  kids_teens_boys_id  uuid := gen_random_uuid();

  -- Home level-1 sections
  home_bedding_id  uuid := gen_random_uuid();
  home_decor_id    uuid := gen_random_uuid();
  home_kitchen_id  uuid := gen_random_uuid();
  home_bathroom_id uuid := gen_random_uuid();

  -- Beauty level-1 sections
  beauty_skincare_id  uuid := gen_random_uuid();
  beauty_hair_id      uuid := gen_random_uuid();
  beauty_makeup_id    uuid := gen_random_uuid();
  beauty_fragrance_id uuid := gen_random_uuid();
  beauty_nails_id     uuid := gen_random_uuid();

  -- Beauty level-2 parents
  beauty_face_care_id   uuid := gen_random_uuid();
  beauty_body_care_id   uuid := gen_random_uuid();
  beauty_face_makeup_id uuid := gen_random_uuid();
  beauty_eye_makeup_id  uuid := gen_random_uuid();
  beauty_lip_makeup_id  uuid := gen_random_uuid();

BEGIN
  DELETE FROM public.categories;

  -- ============================================================
  -- ROOTS
  -- ============================================================
  INSERT INTO public.categories (id, parent_id, slug, name, image_url, sort_order) VALUES
    (women_id,  NULL, 'women',  'Women',  'https://images.unsplash.com/photo-1485231183945-fffde7cc051e?auto=format&fit=crop&w=900&q=80', 0),
    (men_id,    NULL, 'men',    'Men',    'https://images.unsplash.com/photo-1490114538077-0a7f8cb49891?auto=format&fit=crop&w=900&q=80', 1),
    (kids_id,   NULL, 'kids',   'Kids',   'https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?auto=format&fit=crop&w=900&q=80', 2),
    (home_id,   NULL, 'home',   'Home',   'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&w=900&q=80', 3),
    (beauty_id, NULL, 'beauty', 'Beauty', 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=900&q=80', 4);

  -- ============================================================
  -- WOMEN — level-1 sections
  -- ============================================================
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (women_clothing_id,    women_id, 'women-clothing',    'Clothing',    0),
    (women_shoes_id,       women_id, 'women-shoes',       'Shoes',       1),
    (women_bags_id,        women_id, 'women-bags',        'Bags',        2),
    (women_accessories_id, women_id, 'women-accessories', 'Accessories', 3);

  -- Women Clothing — level-2 (activewear is itself a parent → assigned ID)
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(),   women_clothing_id, 'women-tops',      'Tops & T-Shirts',      0),
    (gen_random_uuid(),   women_clothing_id, 'women-dresses',   'Dresses',              1),
    (gen_random_uuid(),   women_clothing_id, 'women-skirts',    'Skirts',               2),
    (gen_random_uuid(),   women_clothing_id, 'women-trousers',  'Trousers & Jeans',     3),
    (gen_random_uuid(),   women_clothing_id, 'women-jackets',   'Jackets & Coats',      4),
    (gen_random_uuid(),   women_clothing_id, 'women-knitwear',  'Sweaters & Knitwear',  5),
    (gen_random_uuid(),   women_clothing_id, 'women-blazers',   'Blazers & Suits',      6),
    (gen_random_uuid(),   women_clothing_id, 'women-blouses',   'Blouses & Shirts',     7),
    (women_activewear_id, women_clothing_id, 'women-activewear','Activewear',           8),
    (gen_random_uuid(),   women_clothing_id, 'women-lingerie',  'Lingerie & Underwear', 9),
    (gen_random_uuid(),   women_clothing_id, 'women-swimwear',  'Swimwear',             10),
    (gen_random_uuid(),   women_clothing_id, 'women-nightwear', 'Nightwear',            11);

  -- Women Activewear — level-3
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), women_activewear_id, 'women-sports-bras',      'Sports Bras',      0),
    (gen_random_uuid(), women_activewear_id, 'women-leggings',         'Leggings',         1),
    (gen_random_uuid(), women_activewear_id, 'women-running-tops',     'Running Tops',     2),
    (gen_random_uuid(), women_activewear_id, 'women-training-jackets', 'Training Jackets', 3),
    (gen_random_uuid(), women_activewear_id, 'women-yoga-wear',        'Yoga Wear',        4);

  -- Women Shoes — level-2
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), women_shoes_id, 'women-shoes-sneakers', 'Sneakers', 0),
    (gen_random_uuid(), women_shoes_id, 'women-shoes-boots',    'Boots',    1),
    (gen_random_uuid(), women_shoes_id, 'women-shoes-heels',    'Heels',    2),
    (gen_random_uuid(), women_shoes_id, 'women-shoes-flats',    'Flats',    3),
    (gen_random_uuid(), women_shoes_id, 'women-shoes-sandals',  'Sandals',  4),
    (gen_random_uuid(), women_shoes_id, 'women-shoes-loafers',  'Loafers',  5),
    (gen_random_uuid(), women_shoes_id, 'women-shoes-slippers', 'Slippers', 6);

  -- Women Bags — level-2
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), women_bags_id, 'women-handbags',      'Handbags',      0),
    (gen_random_uuid(), women_bags_id, 'women-shoulder-bags', 'Shoulder Bags', 1),
    (gen_random_uuid(), women_bags_id, 'women-backpacks',     'Backpacks',     2),
    (gen_random_uuid(), women_bags_id, 'women-clutches',      'Clutches',      3),
    (gen_random_uuid(), women_bags_id, 'women-totes',         'Tote Bags',     4),
    (gen_random_uuid(), women_bags_id, 'women-wallets',       'Wallets',       5);

  -- Women Accessories — level-2
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), women_accessories_id, 'women-jewellery',        'Jewellery',        0),
    (gen_random_uuid(), women_accessories_id, 'women-watches',          'Watches',          1),
    (gen_random_uuid(), women_accessories_id, 'women-sunglasses',       'Sunglasses',       2),
    (gen_random_uuid(), women_accessories_id, 'women-scarves',          'Scarves',          3),
    (gen_random_uuid(), women_accessories_id, 'women-belts',            'Belts',            4),
    (gen_random_uuid(), women_accessories_id, 'women-hats',             'Hats',             5),
    (gen_random_uuid(), women_accessories_id, 'women-hair-accessories', 'Hair Accessories', 6);

  -- ============================================================
  -- MEN — level-1 sections
  -- ============================================================
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (men_clothing_id,    men_id, 'men-clothing',    'Clothing',    0),
    (men_shoes_id,       men_id, 'men-shoes',       'Shoes',       1),
    (men_bags_id,        men_id, 'men-bags',        'Bags',        2),
    (men_accessories_id, men_id, 'men-accessories', 'Accessories', 3);

  -- Men Clothing — level-2
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), men_clothing_id, 'men-tshirts',    'T-Shirts & Tops',     0),
    (gen_random_uuid(), men_clothing_id, 'men-shirts',     'Shirts',              1),
    (gen_random_uuid(), men_clothing_id, 'men-trousers',   'Trousers & Jeans',    2),
    (gen_random_uuid(), men_clothing_id, 'men-jackets',    'Jackets & Coats',     3),
    (gen_random_uuid(), men_clothing_id, 'men-knitwear',   'Sweaters & Knitwear', 4),
    (gen_random_uuid(), men_clothing_id, 'men-suits',      'Suits & Blazers',     5),
    (men_activewear_id, men_clothing_id, 'men-activewear', 'Activewear',          6),
    (gen_random_uuid(), men_clothing_id, 'men-underwear',  'Underwear',           7),
    (gen_random_uuid(), men_clothing_id, 'men-swimwear',   'Swimwear',            8);

  -- Men Activewear — level-3
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), men_activewear_id, 'men-sports-tshirts',    'Sports T-Shirts',   0),
    (gen_random_uuid(), men_activewear_id, 'men-training-trousers', 'Training Trousers', 1),
    (gen_random_uuid(), men_activewear_id, 'men-running-gear',      'Running Gear',      2),
    (gen_random_uuid(), men_activewear_id, 'men-training-jackets',  'Training Jackets',  3);

  -- Men Shoes — level-2
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), men_shoes_id, 'men-shoes-sneakers', 'Sneakers',    0),
    (gen_random_uuid(), men_shoes_id, 'men-shoes-boots',    'Boots',       1),
    (gen_random_uuid(), men_shoes_id, 'men-shoes-loafers',  'Loafers',     2),
    (gen_random_uuid(), men_shoes_id, 'men-shoes-dress',    'Dress Shoes', 3),
    (gen_random_uuid(), men_shoes_id, 'men-shoes-sandals',  'Sandals',     4),
    (gen_random_uuid(), men_shoes_id, 'men-shoes-slippers', 'Slippers',    5);

  -- Men Bags — level-2
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), men_bags_id, 'men-backpacks',      'Backpacks',      0),
    (gen_random_uuid(), men_bags_id, 'men-briefcases',     'Briefcases',     1),
    (gen_random_uuid(), men_bags_id, 'men-wallets',        'Wallets',        2),
    (gen_random_uuid(), men_bags_id, 'men-messenger-bags', 'Messenger Bags', 3);

  -- Men Accessories — level-2
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), men_accessories_id, 'men-ties',       'Ties & Bow Ties', 0),
    (gen_random_uuid(), men_accessories_id, 'men-watches',    'Watches',         1),
    (gen_random_uuid(), men_accessories_id, 'men-sunglasses', 'Sunglasses',      2),
    (gen_random_uuid(), men_accessories_id, 'men-belts',      'Belts',           3),
    (gen_random_uuid(), men_accessories_id, 'men-cufflinks',  'Cufflinks',       4),
    (gen_random_uuid(), men_accessories_id, 'men-hats',       'Hats',            5),
    (gen_random_uuid(), men_accessories_id, 'men-scarves',    'Scarves',         6);

  -- ============================================================
  -- KIDS — level-1 sections
  -- ============================================================
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (kids_baby_id,  kids_id, 'kids-baby',  'Baby 0–24 months',  0),
    (kids_girls_id, kids_id, 'kids-girls', 'Girls 2–14 years',  1),
    (kids_boys_id,  kids_id, 'kids-boys',  'Boys 2–14 years',   2),
    (kids_teens_id, kids_id, 'kids-teens', 'Teens 14–18 years', 3);

  -- Kids Baby — level-2
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), kids_baby_id, 'kids-baby-bodysuits', 'Bodysuits & Onesies',  0),
    (gen_random_uuid(), kids_baby_id, 'kids-baby-tops',      'Tops & Sweaters',      1),
    (gen_random_uuid(), kids_baby_id, 'kids-baby-trousers',  'Trousers & Leggings',  2),
    (gen_random_uuid(), kids_baby_id, 'kids-baby-dresses',   'Dresses & Skirts',     3),
    (gen_random_uuid(), kids_baby_id, 'kids-baby-outerwear', 'Outerwear',            4),
    (gen_random_uuid(), kids_baby_id, 'kids-baby-shoes',     'Shoes & Socks',        5);

  -- Kids Girls — level-2
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), kids_girls_id, 'kids-girls-tops',        'Tops & T-Shirts',     0),
    (gen_random_uuid(), kids_girls_id, 'kids-girls-dresses',     'Dresses & Skirts',    1),
    (gen_random_uuid(), kids_girls_id, 'kids-girls-trousers',    'Trousers & Leggings', 2),
    (gen_random_uuid(), kids_girls_id, 'kids-girls-outerwear',   'Outerwear',           3),
    (gen_random_uuid(), kids_girls_id, 'kids-girls-shoes',       'Shoes',               4),
    (gen_random_uuid(), kids_girls_id, 'kids-girls-accessories', 'Accessories',         5);

  -- Kids Boys — level-2
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), kids_boys_id, 'kids-boys-tshirts',      'T-Shirts & Tops',  0),
    (gen_random_uuid(), kids_boys_id, 'kids-boys-trousers',     'Trousers & Jeans', 1),
    (gen_random_uuid(), kids_boys_id, 'kids-boys-shirts',       'Shirts',           2),
    (gen_random_uuid(), kids_boys_id, 'kids-boys-outerwear',    'Outerwear',        3),
    (gen_random_uuid(), kids_boys_id, 'kids-boys-shoes',        'Shoes',            4),
    (gen_random_uuid(), kids_boys_id, 'kids-boys-accessories',  'Accessories',      5);

  -- Kids Teens — level-2 (sub-sections, both are parents of level-3)
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (kids_teens_girls_id, kids_teens_id, 'kids-teens-girls', 'Girls Teens', 0),
    (kids_teens_boys_id,  kids_teens_id, 'kids-teens-boys',  'Boys Teens',  1);

  -- Kids Teens Girls — level-3
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), kids_teens_girls_id, 'kids-teens-girls-tops',     'Tops & Dresses',   0),
    (gen_random_uuid(), kids_teens_girls_id, 'kids-teens-girls-trousers', 'Trousers & Jeans', 1),
    (gen_random_uuid(), kids_teens_girls_id, 'kids-teens-girls-outerwear','Outerwear',        2);

  -- Kids Teens Boys — level-3
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), kids_teens_boys_id, 'kids-teens-boys-tshirts',   'T-Shirts & Tops',  0),
    (gen_random_uuid(), kids_teens_boys_id, 'kids-teens-boys-trousers',  'Trousers & Jeans', 1),
    (gen_random_uuid(), kids_teens_boys_id, 'kids-teens-boys-outerwear', 'Outerwear',        2);

  -- ============================================================
  -- HOME — level-1 sections
  -- ============================================================
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (home_bedding_id,  home_id, 'home-bedding',  'Bedding & Textiles', 0),
    (home_decor_id,    home_id, 'home-decor',    'Décor & Interior',   1),
    (home_kitchen_id,  home_id, 'home-kitchen',  'Kitchen & Dining',   2),
    (home_bathroom_id, home_id, 'home-bathroom', 'Bathroom',           3);

  -- Home Bedding — level-2
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), home_bedding_id, 'home-bed-linen', 'Bed Linen',         0),
    (gen_random_uuid(), home_bedding_id, 'home-pillows',   'Pillows & Quilts',  1),
    (gen_random_uuid(), home_bedding_id, 'home-towels',    'Towels',            2),
    (gen_random_uuid(), home_bedding_id, 'home-blankets',  'Blankets & Throws', 3);

  -- Home Décor — level-2
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), home_decor_id, 'home-cushions', 'Cushions',          0),
    (gen_random_uuid(), home_decor_id, 'home-candles',  'Candles & Scents',  1),
    (gen_random_uuid(), home_decor_id, 'home-rugs',     'Rugs',              2),
    (gen_random_uuid(), home_decor_id, 'home-curtains', 'Curtains & Blinds', 3),
    (gen_random_uuid(), home_decor_id, 'home-mirrors',  'Mirrors',           4),
    (gen_random_uuid(), home_decor_id, 'home-wall-art', 'Wall Art',          5);

  -- Home Kitchen — level-2
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), home_kitchen_id, 'home-tableware',        'Tableware',              0),
    (gen_random_uuid(), home_kitchen_id, 'home-glasses',          'Glasses & Mugs',         1),
    (gen_random_uuid(), home_kitchen_id, 'home-kitchen-textiles', 'Kitchen Textiles',       2),
    (gen_random_uuid(), home_kitchen_id, 'home-storage',          'Storage & Organisation', 3);

  -- Home Bathroom — level-2
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), home_bathroom_id, 'home-bath-textiles',    'Bath Textiles',    0),
    (gen_random_uuid(), home_bathroom_id, 'home-bath-accessories', 'Bath Accessories', 1),
    (gen_random_uuid(), home_bathroom_id, 'home-bath-storage',     'Bathroom Storage', 2);

  -- ============================================================
  -- BEAUTY — level-1 sections
  -- ============================================================
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (beauty_skincare_id,  beauty_id, 'beauty-skincare',  'Skincare',  0),
    (beauty_hair_id,      beauty_id, 'beauty-hair',      'Hair Care', 1),
    (beauty_makeup_id,    beauty_id, 'beauty-makeup',    'Makeup',    2),
    (beauty_fragrance_id, beauty_id, 'beauty-fragrance', 'Fragrance', 3),
    (beauty_nails_id,     beauty_id, 'beauty-nails',     'Nail Care', 4);

  -- Beauty Skincare — level-2 (face care + body care are parents; lip care is leaf)
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (beauty_face_care_id, beauty_skincare_id, 'beauty-face-care', 'Face Care', 0),
    (beauty_body_care_id, beauty_skincare_id, 'beauty-body-care', 'Body Care', 1),
    (gen_random_uuid(),   beauty_skincare_id, 'beauty-lip-care',  'Lip Care',  2);

  -- Beauty Face Care — level-3
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), beauty_face_care_id, 'beauty-cleansers',      'Cleansers & Toners',  0),
    (gen_random_uuid(), beauty_face_care_id, 'beauty-moisturisers',   'Moisturisers',        1),
    (gen_random_uuid(), beauty_face_care_id, 'beauty-serums',         'Serums & Treatments', 2),
    (gen_random_uuid(), beauty_face_care_id, 'beauty-eye-care',       'Eye Care',            3),
    (gen_random_uuid(), beauty_face_care_id, 'beauty-sun-protection', 'Sun Protection',      4);

  -- Beauty Body Care — level-3
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), beauty_body_care_id, 'beauty-body-lotions', 'Body Lotions', 0),
    (gen_random_uuid(), beauty_body_care_id, 'beauty-body-wash',    'Body Wash',    1),
    (gen_random_uuid(), beauty_body_care_id, 'beauty-exfoliants',   'Exfoliants',   2);

  -- Beauty Hair Care — level-2
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), beauty_hair_id, 'beauty-shampoo',          'Shampoo & Conditioner', 0),
    (gen_random_uuid(), beauty_hair_id, 'beauty-hair-styling',     'Hair Styling',          1),
    (gen_random_uuid(), beauty_hair_id, 'beauty-hair-treatments',  'Hair Treatments',       2),
    (gen_random_uuid(), beauty_hair_id, 'beauty-hair-accessories', 'Hair Accessories',      3);

  -- Beauty Makeup — level-2 sub-sections (all are parents of level-3)
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (beauty_face_makeup_id, beauty_makeup_id, 'beauty-face-makeup', 'Face Makeup', 0),
    (beauty_eye_makeup_id,  beauty_makeup_id, 'beauty-eye-makeup',  'Eye Makeup',  1),
    (beauty_lip_makeup_id,  beauty_makeup_id, 'beauty-lip-makeup',  'Lip Makeup',  2);

  -- Beauty Face Makeup — level-3
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), beauty_face_makeup_id, 'beauty-foundation', 'Foundation & Concealer', 0),
    (gen_random_uuid(), beauty_face_makeup_id, 'beauty-blush',      'Blush & Bronzer',        1),
    (gen_random_uuid(), beauty_face_makeup_id, 'beauty-primers',    'Primers',                2);

  -- Beauty Eye Makeup — level-3
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), beauty_eye_makeup_id, 'beauty-mascara',   'Mascara',   0),
    (gen_random_uuid(), beauty_eye_makeup_id, 'beauty-eyeliner',  'Eyeliner',  1),
    (gen_random_uuid(), beauty_eye_makeup_id, 'beauty-eyeshadow', 'Eyeshadow', 2);

  -- Beauty Lip Makeup — level-3
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), beauty_lip_makeup_id, 'beauty-lipstick',  'Lipstick',  0),
    (gen_random_uuid(), beauty_lip_makeup_id, 'beauty-lip-gloss', 'Lip Gloss', 1),
    (gen_random_uuid(), beauty_lip_makeup_id, 'beauty-lip-liner', 'Lip Liner', 2);

  -- Beauty Fragrance — level-2
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), beauty_fragrance_id, 'beauty-fragrance-women',  'Women''s Fragrance', 0),
    (gen_random_uuid(), beauty_fragrance_id, 'beauty-fragrance-men',    'Men''s Fragrance',   1),
    (gen_random_uuid(), beauty_fragrance_id, 'beauty-fragrance-unisex', 'Unisex Fragrance',   2);

  -- Beauty Nail Care — level-2
  INSERT INTO public.categories (id, parent_id, slug, name, sort_order) VALUES
    (gen_random_uuid(), beauty_nails_id, 'beauty-nail-polish', 'Nail Polish', 0),
    (gen_random_uuid(), beauty_nails_id, 'beauty-nail-tools',  'Nail Tools',  1);

END $$;
