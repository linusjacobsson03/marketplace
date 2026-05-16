-- =============================================================================
-- Säljares ansökan till Nordmark + admin-granskning
-- =============================================================================

alter table public.merchants
  add column if not exists seller_application text,
  add column if not exists application_rejected_at timestamptz,
  add column if not exists application_review_note text,
  add column if not exists ever_approved boolean not null default false;

-- Befintliga butiker: fyll med butiksbeskrivning så raden uppfyller NOT NULL
update public.merchants
set seller_application = coalesce(
  nullif(trim(description), ''),
  'Befintlig butik (före ansökningsflöde). Uppdatera gärna en fullständig presentation under inställningar om ni vill.'
)
where seller_application is null or trim(seller_application) = '';

alter table public.merchants
  alter column seller_application set not null;

create index if not exists idx_merchants_pending_application
  on public.merchants (created_at desc)
  where approved = false
    and application_rejected_at is null
    and ever_approved = false;
