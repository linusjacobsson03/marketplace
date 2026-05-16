-- =============================================================================
-- Nordmark Marketplace — initial schema
-- =============================================================================
-- Kör denna i Supabase SQL editor (eller `supabase db push` om du använder CLI).

create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm";

-- =============================================================================
-- Enums
-- =============================================================================
do $$ begin
  create type user_role as enum ('customer', 'merchant', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type product_status as enum ('draft', 'active', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type order_status as enum ('pending', 'paid', 'fulfilled', 'cancelled');
exception when duplicate_object then null; end $$;

-- =============================================================================
-- Profiles (kopplad till auth.users)
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null default 'customer',
  full_name text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto-skapa profil vid signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', null),
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'customer')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- =============================================================================
-- Merchants
-- =============================================================================
create table if not exists public.merchants (
  id uuid primary key default uuid_generate_v4(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  slug text not null unique,
  store_name text not null,
  description text,
  logo_url text,
  banner_url text,
  stripe_account_id text unique,
  onboarding_complete boolean not null default false,
  approved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_merchants_slug on public.merchants(slug);
create index if not exists idx_merchants_approved on public.merchants(approved) where approved = true;

-- =============================================================================
-- Categories (hierarkiska)
-- =============================================================================
create table if not exists public.categories (
  id uuid primary key default uuid_generate_v4(),
  parent_id uuid references public.categories(id) on delete set null,
  slug text not null unique,
  name text not null,
  image_url text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_categories_parent on public.categories(parent_id);

-- =============================================================================
-- Brands
-- =============================================================================
create table if not exists public.brands (
  id uuid primary key default uuid_generate_v4(),
  slug text not null unique,
  name text not null,
  logo_url text,
  description text,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- Products
-- =============================================================================
create table if not exists public.products (
  id uuid primary key default uuid_generate_v4(),
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  slug text not null unique,
  title text not null,
  description text,
  brand_id uuid references public.brands(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  base_price int not null,
  currency text not null default 'SEK',
  status product_status not null default 'draft',
  search_text text generated always as (
    coalesce(title, '') || ' ' || coalesce(description, '')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_products_merchant on public.products(merchant_id);
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_brand on public.products(brand_id);
create index if not exists idx_products_status on public.products(status);
create index if not exists idx_products_search on public.products using gin (search_text gin_trgm_ops);

-- =============================================================================
-- Product variants
-- =============================================================================
create table if not exists public.product_variants (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique,
  size text,
  color text,
  color_hex text,
  price int not null,
  stock_qty int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_variants_product on public.product_variants(product_id);

-- =============================================================================
-- Product images
-- =============================================================================
create table if not exists public.product_images (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete cascade,
  url text not null,
  sort_order int not null default 0,
  alt_text text
);
create index if not exists idx_images_product on public.product_images(product_id);
create index if not exists idx_images_variant on public.product_images(variant_id);

-- =============================================================================
-- Carts
-- =============================================================================
create table if not exists public.carts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade,
  session_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cart_owner_check check ((user_id is not null) or (session_id is not null))
);
create unique index if not exists idx_cart_user on public.carts(user_id) where user_id is not null;
create unique index if not exists idx_cart_session on public.carts(session_id) where session_id is not null;

create table if not exists public.cart_items (
  id uuid primary key default uuid_generate_v4(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  qty int not null check (qty > 0),
  created_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);
create index if not exists idx_cart_items_cart on public.cart_items(cart_id);

-- =============================================================================
-- Orders & order items
-- =============================================================================
create table if not exists public.orders (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  merchant_id uuid not null references public.merchants(id) on delete restrict,
  stripe_session_id text unique,
  stripe_payment_intent_id text,
  status order_status not null default 'pending',
  subtotal int not null,
  fee int not null default 0,
  shipping int not null default 0,
  total int not null,
  currency text not null default 'SEK',
  shipping_address jsonb,
  customer_email text,
  fulfilled_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_merchant on public.orders(merchant_id);
create index if not exists idx_orders_status on public.orders(status);

create table if not exists public.order_items (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid not null references public.orders(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete restrict,
  qty int not null check (qty > 0),
  unit_price int not null,
  snapshot jsonb not null
);
create index if not exists idx_order_items_order on public.order_items(order_id);

-- =============================================================================
-- Webhook idempotens
-- =============================================================================
create table if not exists public.webhook_events (
  id uuid primary key default uuid_generate_v4(),
  stripe_event_id text not null unique,
  type text not null,
  payload jsonb not null,
  processed_at timestamptz not null default now()
);

-- =============================================================================
-- updated_at-trigger
-- =============================================================================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_merchants_updated on public.merchants;
create trigger trg_merchants_updated before update on public.merchants
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_products_updated on public.products;
create trigger trg_products_updated before update on public.products
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_carts_updated on public.carts;
create trigger trg_carts_updated before update on public.carts
  for each row execute procedure public.set_updated_at();

-- =============================================================================
-- Storage bucket för produktbilder
-- =============================================================================
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- =============================================================================
-- Row Level Security
-- =============================================================================

-- helper: är aktuell användare admin?
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- helper: ägare till en handlare?
create or replace function public.owns_merchant(_merchant_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists(select 1 from public.merchants where id = _merchant_id and owner_id = auth.uid());
$$;

-- ---------------- profiles
alter table public.profiles enable row level security;

drop policy if exists "profiles_self_select" on public.profiles;
create policy "profiles_self_select" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_self_update" on public.profiles;
create policy "profiles_self_update" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- ---------------- merchants
alter table public.merchants enable row level security;

drop policy if exists "merchants_public_read_approved" on public.merchants;
create policy "merchants_public_read_approved" on public.merchants
  for select using (approved = true or owner_id = auth.uid() or public.is_admin());

drop policy if exists "merchants_owner_insert" on public.merchants;
create policy "merchants_owner_insert" on public.merchants
  for insert with check (owner_id = auth.uid());

drop policy if exists "merchants_owner_update" on public.merchants;
create policy "merchants_owner_update" on public.merchants
  for update using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

-- ---------------- categories & brands (publika, admin-edit)
alter table public.categories enable row level security;
drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read" on public.categories for select using (true);
drop policy if exists "categories_admin_write" on public.categories;
create policy "categories_admin_write" on public.categories for all using (public.is_admin()) with check (public.is_admin());

alter table public.brands enable row level security;
drop policy if exists "brands_public_read" on public.brands;
create policy "brands_public_read" on public.brands for select using (true);
drop policy if exists "brands_admin_write" on public.brands;
create policy "brands_admin_write" on public.brands for all using (public.is_admin()) with check (public.is_admin());

-- ---------------- products
alter table public.products enable row level security;

drop policy if exists "products_public_read_active" on public.products;
create policy "products_public_read_active" on public.products
  for select using (
    status = 'active'
    or public.owns_merchant(merchant_id)
    or public.is_admin()
  );

drop policy if exists "products_merchant_write" on public.products;
create policy "products_merchant_write" on public.products
  for all using (public.owns_merchant(merchant_id) or public.is_admin())
  with check (public.owns_merchant(merchant_id) or public.is_admin());

-- ---------------- variants
alter table public.product_variants enable row level security;

drop policy if exists "variants_public_read" on public.product_variants;
create policy "variants_public_read" on public.product_variants
  for select using (
    exists (
      select 1 from public.products p
      where p.id = product_id
        and (p.status = 'active' or public.owns_merchant(p.merchant_id) or public.is_admin())
    )
  );

drop policy if exists "variants_merchant_write" on public.product_variants;
create policy "variants_merchant_write" on public.product_variants
  for all using (
    exists (select 1 from public.products p where p.id = product_id and (public.owns_merchant(p.merchant_id) or public.is_admin()))
  )
  with check (
    exists (select 1 from public.products p where p.id = product_id and (public.owns_merchant(p.merchant_id) or public.is_admin()))
  );

-- ---------------- images
alter table public.product_images enable row level security;

drop policy if exists "images_public_read" on public.product_images;
create policy "images_public_read" on public.product_images
  for select using (
    exists (select 1 from public.products p where p.id = product_id and (p.status = 'active' or public.owns_merchant(p.merchant_id) or public.is_admin()))
  );

drop policy if exists "images_merchant_write" on public.product_images;
create policy "images_merchant_write" on public.product_images
  for all using (
    exists (select 1 from public.products p where p.id = product_id and (public.owns_merchant(p.merchant_id) or public.is_admin()))
  )
  with check (
    exists (select 1 from public.products p where p.id = product_id and (public.owns_merchant(p.merchant_id) or public.is_admin()))
  );

-- ---------------- carts & cart_items
alter table public.carts enable row level security;

drop policy if exists "carts_owner_all" on public.carts;
create policy "carts_owner_all" on public.carts
  for all using (
    user_id = auth.uid()
    or (session_id is not null and current_setting('request.jwt.claims', true)::jsonb is null)
  )
  with check (
    user_id = auth.uid()
    or (session_id is not null)
  );

alter table public.cart_items enable row level security;

drop policy if exists "cart_items_owner_all" on public.cart_items;
create policy "cart_items_owner_all" on public.cart_items
  for all using (
    exists (select 1 from public.carts c where c.id = cart_id and (c.user_id = auth.uid() or c.session_id is not null))
  )
  with check (
    exists (select 1 from public.carts c where c.id = cart_id and (c.user_id = auth.uid() or c.session_id is not null))
  );

-- Carts hanteras främst via service_role i server actions för att hålla policy-ytan smal.

-- ---------------- orders
alter table public.orders enable row level security;

drop policy if exists "orders_user_read" on public.orders;
create policy "orders_user_read" on public.orders
  for select using (
    user_id = auth.uid()
    or public.owns_merchant(merchant_id)
    or public.is_admin()
  );

drop policy if exists "orders_merchant_update" on public.orders;
create policy "orders_merchant_update" on public.orders
  for update using (public.owns_merchant(merchant_id) or public.is_admin())
  with check (public.owns_merchant(merchant_id) or public.is_admin());

alter table public.order_items enable row level security;

drop policy if exists "order_items_read" on public.order_items;
create policy "order_items_read" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (o.user_id = auth.uid() or public.owns_merchant(o.merchant_id) or public.is_admin())
    )
  );

-- ---------------- webhook_events (bara service-role skriver)
alter table public.webhook_events enable row level security;
drop policy if exists "webhook_admin_read" on public.webhook_events;
create policy "webhook_admin_read" on public.webhook_events
  for select using (public.is_admin());

-- =============================================================================
-- Storage policies för produktbilder
-- =============================================================================
drop policy if exists "Public read product images" on storage.objects;
create policy "Public read product images" on storage.objects
  for select using (bucket_id = 'product-images');

drop policy if exists "Authenticated upload product images" on storage.objects;
create policy "Authenticated upload product images" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images');

drop policy if exists "Owner delete product images" on storage.objects;
create policy "Owner delete product images" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and owner = auth.uid());

drop policy if exists "Owner update product images" on storage.objects;
create policy "Owner update product images" on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and owner = auth.uid())
  with check (bucket_id = 'product-images' and owner = auth.uid());
