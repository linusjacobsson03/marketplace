-- Blog / Inspiration posts
CREATE TABLE IF NOT EXISTS public.blog_posts (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title               text NOT NULL,
  slug                text NOT NULL UNIQUE,
  excerpt             text,
  content             text NOT NULL DEFAULT '',
  cover_image_url     text,
  category            text NOT NULL DEFAULT 'inspiration',
  -- 'inspiration' | 'tips' | 'best_in_test' | 'news'
  status              text NOT NULL DEFAULT 'draft',
  -- 'draft' | 'review' | 'published'
  author_merchant_id  uuid REFERENCES public.merchants(id) ON DELETE SET NULL,
  author_name         text NOT NULL DEFAULT 'Nordmark',
  published_at        timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS blog_posts_status_date ON public.blog_posts (status, published_at DESC);
CREATE INDEX IF NOT EXISTS blog_posts_slug_idx ON public.blog_posts (slug);
