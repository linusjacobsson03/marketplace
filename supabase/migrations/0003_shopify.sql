-- =============================================================================
-- Storefront, SEO, CRM (Shopify-lik handlarpanel)
-- Kör efter 0002_wholesale.sql i Supabase SQL editor.
-- =============================================================================

-- Merchants: storefront + SEO
alter table public.merchants
  add column if not exists hero_title text,
  add column if not exists hero_subtitle text,
  add column if not exists about text,
  add column if not exists contact_email text,
  add column if not exists contact_phone text,
  add column if not exists contact_address text,
  add column if not exists social_instagram text,
  add column if not exists social_facebook text,
  add column if not exists social_tiktok text,
  add column if not exists social_website text,
  add column if not exists accent_color text default '#0F172A',
  add column if not exists seo_title text,
  add column if not exists seo_description text,
  add column if not exists og_image_url text;

-- Products: SEO
alter table public.products
  add column if not exists seo_title text,
  add column if not exists seo_description text,
  add column if not exists og_image_url text;

-- =============================================================================
-- Merchant CRM: anteckningar per kund (identifierad via user_id eller e-post)
-- =============================================================================
create table if not exists public.merchant_customer_notes (
  id uuid primary key default uuid_generate_v4(),
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  customer_user_id uuid references auth.users(id) on delete set null,
  customer_email text,
  notes text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint merchant_customer_notes_customer_check check (
    customer_user_id is not null or (customer_email is not null and length(trim(customer_email)) > 0)
  )
);

create unique index if not exists idx_merchant_customer_notes_user
  on public.merchant_customer_notes(merchant_id, customer_user_id)
  where customer_user_id is not null;

create unique index if not exists idx_merchant_customer_notes_email
  on public.merchant_customer_notes(merchant_id, lower(trim(customer_email)))
  where customer_user_id is null;

create index if not exists idx_merchant_customer_notes_merchant on public.merchant_customer_notes(merchant_id);

drop trigger if exists trg_merchant_customer_notes_updated on public.merchant_customer_notes;
create trigger trg_merchant_customer_notes_updated before update on public.merchant_customer_notes
  for each row execute procedure public.set_updated_at();

alter table public.merchant_customer_notes enable row level security;

drop policy if exists "merchant_notes_owner_all" on public.merchant_customer_notes;
create policy "merchant_notes_owner_all" on public.merchant_customer_notes
  for all using (public.owns_merchant(merchant_id) or public.is_admin())
  with check (public.owns_merchant(merchant_id) or public.is_admin());
