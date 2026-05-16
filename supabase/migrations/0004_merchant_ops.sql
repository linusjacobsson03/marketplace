-- Orderflöde: packning / utskick (kompletterar fulfilled_at)
alter table public.orders
  add column if not exists packed_at timestamptz,
  add column if not exists shipped_at timestamptz;

comment on column public.orders.packed_at is 'Handlare markerat som packad (valfritt steg före utskick).';
comment on column public.orders.shipped_at is 'Satt när order markeras som skickad/levererad (fulfilled).';

-- Returer (handlarhantering; kundinitiering kan läggas till senare)
create table if not exists public.merchant_return_requests (
  id uuid primary key default uuid_generate_v4(),
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete restrict,
  status text not null default 'open'
    check (status in ('open', 'approved', 'received', 'closed', 'rejected')),
  reason text,
  merchant_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_return_requests_merchant on public.merchant_return_requests(merchant_id);
create index if not exists idx_return_requests_order on public.merchant_return_requests(order_id);

drop trigger if exists trg_merchant_return_requests_updated on public.merchant_return_requests;
create trigger trg_merchant_return_requests_updated before update on public.merchant_return_requests
  for each row execute procedure public.set_updated_at();

alter table public.merchant_return_requests enable row level security;

drop policy if exists "return_requests_merchant_all" on public.merchant_return_requests;
create policy "return_requests_merchant_all" on public.merchant_return_requests
  for all using (public.owns_merchant(merchant_id) or public.is_admin())
  with check (public.owns_merchant(merchant_id) or public.is_admin());

-- Rabattkoder per handlare
create table if not exists public.merchant_discount_codes (
  id uuid primary key default uuid_generate_v4(),
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  code text not null,
  percent_off int not null check (percent_off >= 1 and percent_off <= 100),
  min_subtotal_kr int not null default 0 check (min_subtotal_kr >= 0),
  active boolean not null default true,
  expires_at timestamptz,
  max_redemptions int,
  redemption_count int not null default 0 check (redemption_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_merchant_discount_codes_merchant_code_lower
  on public.merchant_discount_codes (merchant_id, lower(trim(code)));

create index if not exists idx_merchant_discount_codes_merchant on public.merchant_discount_codes(merchant_id);

drop trigger if exists trg_merchant_discount_codes_updated on public.merchant_discount_codes;
create trigger trg_merchant_discount_codes_updated before update on public.merchant_discount_codes
  for each row execute procedure public.set_updated_at();

alter table public.merchant_discount_codes enable row level security;

drop policy if exists "merchant_discount_codes_owner_all" on public.merchant_discount_codes;
create policy "merchant_discount_codes_owner_all" on public.merchant_discount_codes
  for all using (public.owns_merchant(merchant_id) or public.is_admin())
  with check (public.owns_merchant(merchant_id) or public.is_admin());

-- Orders: spara tillämpad rabatt (för historik / rapporter)
alter table public.orders
  add column if not exists discount_code_id uuid references public.merchant_discount_codes(id) on delete set null,
  add column if not exists discount_amount_kr int not null default 0 check (discount_amount_kr >= 0);

-- Validering av rabattkod i kassa (kunder har inte SELECT på koder via RLS)
create or replace function public.validate_merchant_discount(p_merchant_id uuid, p_code text)
returns table (
  id uuid,
  percent_off int,
  min_subtotal_kr int,
  active boolean,
  expires_at timestamptz,
  max_redemptions int,
  redemption_count int
)
language sql
security definer
set search_path = public
stable
as $$
  select d.id, d.percent_off, d.min_subtotal_kr, d.active, d.expires_at, d.max_redemptions, d.redemption_count
  from public.merchant_discount_codes d
  where d.merchant_id = p_merchant_id
    and lower(trim(d.code)) = lower(trim(p_code))
    and d.active = true
    and (d.expires_at is null or d.expires_at >= now())
    and (d.max_redemptions is null or d.redemption_count < d.max_redemptions)
  limit 1;
$$;

grant execute on function public.validate_merchant_discount(uuid, text) to anon, authenticated;

create or replace function public.get_discount_for_checkout(p_discount_id uuid, p_merchant_id uuid)
returns table (
  id uuid,
  percent_off int,
  min_subtotal_kr int,
  active boolean,
  expires_at timestamptz,
  max_redemptions int,
  redemption_count int
)
language sql
security definer
set search_path = public
stable
as $$
  select d.id, d.percent_off, d.min_subtotal_kr, d.active, d.expires_at, d.max_redemptions, d.redemption_count
  from public.merchant_discount_codes d
  where d.id = p_discount_id and d.merchant_id = p_merchant_id
  limit 1;
$$;

grant execute on function public.get_discount_for_checkout(uuid, uuid) to authenticated;
