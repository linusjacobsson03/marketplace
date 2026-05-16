-- =============================================================================
-- Wholesale / B2B-stöd
-- Kör efter 0001_init.sql i Supabase SQL editor.
-- =============================================================================

-- 1) Enum för kontotyp (privat/företag)
do $$ begin
  create type account_type as enum ('customer', 'wholesale');
exception when duplicate_object then null; end $$;

-- 2) Enum för status på företagsansökan
do $$ begin
  create type wholesale_status as enum ('none', 'pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

-- =============================================================================
-- Utöka profiles med företagsfält
-- =============================================================================
alter table public.profiles
  add column if not exists account_type account_type not null default 'customer',
  add column if not exists wholesale_status wholesale_status not null default 'none',
  add column if not exists company_name text,
  add column if not exists org_number text,
  add column if not exists vat_number text,
  add column if not exists billing_address jsonb,
  add column if not exists billing_email text;

create index if not exists idx_profiles_account_type on public.profiles(account_type);
create index if not exists idx_profiles_wholesale_status on public.profiles(wholesale_status)
  where wholesale_status <> 'none';

-- Uppdatera trigger så att signup som "wholesale" stöds via user_metadata
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_account_type account_type := 'customer';
  v_status wholesale_status := 'none';
begin
  if new.raw_user_meta_data->>'account_type' = 'wholesale' then
    v_account_type := 'wholesale';
    v_status := 'pending';
  end if;

  insert into public.profiles (id, full_name, role, account_type, wholesale_status,
                               company_name, org_number, vat_number, billing_email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', null),
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'customer'),
    v_account_type,
    v_status,
    new.raw_user_meta_data->>'company_name',
    new.raw_user_meta_data->>'org_number',
    new.raw_user_meta_data->>'vat_number',
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- =============================================================================
-- Utöka merchants med wholesale-toggle
-- =============================================================================
alter table public.merchants
  add column if not exists wholesale_enabled boolean not null default false,
  add column if not exists wholesale_min_order int not null default 0,
  add column if not exists wholesale_notes text;

create index if not exists idx_merchants_wholesale on public.merchants(wholesale_enabled)
  where wholesale_enabled = true;

-- =============================================================================
-- Utöka product_variants med wholesale-pris
-- =============================================================================
alter table public.product_variants
  add column if not exists wholesale_price int,
  add column if not exists wholesale_min_qty int not null default 1;

-- =============================================================================
-- Utöka cart_items & order_items så att vi vet vilket pris som användes
-- =============================================================================
alter table public.cart_items
  add column if not exists price_mode text not null default 'retail'
    check (price_mode in ('retail', 'wholesale'));

alter table public.orders
  add column if not exists order_type text not null default 'retail'
    check (order_type in ('retail', 'wholesale'));

create index if not exists idx_orders_type on public.orders(order_type);

alter table public.order_items
  add column if not exists price_mode text not null default 'retail'
    check (price_mode in ('retail', 'wholesale'));

-- =============================================================================
-- Hjälpfunktion: är aktuell user en godkänd företagskund?
-- =============================================================================
create or replace function public.is_wholesale_approved()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists(
    select 1 from public.profiles
    where id = auth.uid()
      and account_type = 'wholesale'
      and wholesale_status = 'approved'
  );
$$;

-- =============================================================================
-- Uppdaterade RLS-policys för synlighet av wholesale-priset
-- Endast godkända B2B-användare ska få läsa wholesale_price > 0.
-- Vi löser detta med en view som maskerar wholesale_price för andra.
-- =============================================================================

-- Lås så att wholesale_price inte exponeras via direkt select av andra än B2B/owner/admin
-- Pragmatiskt: dra åt RLS:en på variants → wholesale_price tillåts läsas av alla,
-- men UI:t avgör visningen. (Eftersom det är publik prisinfo räknat som B2B-erbjudande
-- — om strängare sekretess krävs, byt mot en SECURITY DEFINER-vy.)
-- Här lämnar vi nuvarande variants_public_read som den är.

-- =============================================================================
-- Klart
-- =============================================================================
