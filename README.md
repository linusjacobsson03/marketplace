# Nordmark — Multi-vendor marketplace

En Zalando-stil marknadsplats där oberoende handlare säljer mode utan månadsavgift. Plattformen
hanterar konsumentupplevelsen, betalningar och utbetalningar via Stripe Connect — handlare laddar
upp produkter, säljer och får betalt direkt till sina bankkonton.

## Funktioner

**Kundupplevelse**
- Hemsida i Zalando-anda med hero, kategorigrid, märkeskarusell och utvalda produkter
- Kategori- och märkessidor med filter (pris, storlek, färg, märke), sortering och paginering
- Produktdetalj med bildgalleri, varianter och variantkänslig lagervisning
- Sök över titel/beskrivning
- Server-persisterad varukorg (anonym session migreras till användarkontot vid login)
- Kassa via Stripe Checkout med adresshantering, fraktval och separata sessioner per handlare
- Order- och konto-vy

**Handlarpanel**
- Onboarding-wizard: butiksprofil → Stripe Connect (Express) → klart
- Dashboard med försäljnings-KPI:er och senaste ordrar
- Produkt-CRUD med varianter (storlek/färg/lager/pris), bilduppladdning till Supabase Storage
- Ordervy med adressuppgifter och "markera som skickad"-knapp
- Utbetalningsvy som läser balans + payouts direkt från Stripe
- Butiksinställningar (logo, banner, beskrivning) → uppdateras direkt på den publika butikssidan
- Publik storefront `/butik/[slug]`

**Admin**
- Översikt med GMV, plattformsavgifter och nyckeltal
- Godkänn/avpublicera handlare
- CRUD för kategorier (hierarkiska) och märken

**Plattform & säkerhet**
- Row Level Security på alla tabeller — kunder ser bara sina ordrar, handlare bara sina egna data
- Idempotent Stripe-webhook (`checkout.session.completed`, `account.updated`)
- Plattformsavgift parameteriserad via env (`PLATFORM_FEE_PERCENT`, default 8 %)
- Svenska genomgående, valuta SEK, lokaliserade datum

## Teknikstack

- [Next.js 15](https://nextjs.org) (App Router, React 19)
- TypeScript + [Tailwind CSS 3](https://tailwindcss.com) + [shadcn/ui](https://ui.shadcn.com)-komponenter
- [Supabase](https://supabase.com) — Postgres, Auth, Storage
- [Stripe Connect (Express)](https://stripe.com/connect/express) + Stripe Checkout för split-betalningar
- [Zod](https://zod.dev) för validering, [Sonner](https://sonner.emilkowal.ski) för toasts, [Lucide](https://lucide.dev) ikoner

## Snabbstart

### 1. Krav

- Node.js ≥ 20 (testat med 22)
- Ett Supabase-projekt ([supabase.com/dashboard](https://supabase.com/dashboard))
- Ett Stripe-konto i testläge ([dashboard.stripe.com/test](https://dashboard.stripe.com/test/dashboard))
- Stripe CLI för att forwarda webhooks lokalt ([stripe.com/docs/stripe-cli](https://stripe.com/docs/stripe-cli))

### 2. Klona & installera

```bash
git clone <repo>
cd marketplace
npm install
```

### 3. Skapa Supabase-projekt

1. Skapa ett nytt projekt på Supabase
2. Gå till **Project Settings → API** och kopiera:
   - `Project URL`
   - `anon` public key
   - `service_role` secret key
3. Kör SQL-migrationen: öppna **SQL Editor**, klistra in innehållet i `supabase/migrations/0001_init.sql` och kör

### 4. Konfigurera Stripe Connect

1. På Stripe Dashboard → **Settings → Connect → Settings**, aktivera Express-konton
2. Hämta dina nycklar från **Developers → API keys**:
   - `Publishable key` → `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
   - `Secret key` → `STRIPE_SECRET_KEY`
3. Lägg upp en webhook lokalt (se steg 6 nedan)

### 5. Sätt miljövariabler

Kopiera mallen och fyll i:

```bash
cp .env.local.example .env.local
```

Fyll i `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
`STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` och `NEXT_PUBLIC_PLATFORM_FEE_PERCENT`.

### 6. Forwarda webhooks och starta servern

I en separat terminal:

```bash
stripe login
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Kopiera den `whsec_…`-signing-secret som skrivs ut till `STRIPE_WEBHOOK_SECRET` i `.env.local`.

Starta dev-servern:

```bash
npm run dev
```

Öppna [http://localhost:3000](http://localhost:3000).

### 7. (Valfritt) Seed demo-data

```bash
npm run seed
```

Detta skapar:
- 5 huvudkategorier + några underkategorier
- 5 märken
- 2 demo-handlare (`demo+studio@nordmark.test` och `demo+blanc@nordmark.test`, lösenord `demo1234`) — båda redan godkända och med ett dummy Stripe-konto-ID. För att faktiskt kunna ta betalningar måste deras handlarkonto bytas mot ett riktigt Stripe Connect-konto via onboarding.
- ~20 produkter med varianter och placeholder-bilder från Unsplash

### 8. Gör dig själv till admin

I Supabase SQL Editor:

```sql
update public.profiles set role = 'admin' where id = (
  select id from auth.users where email = 'din@email.se'
);
```

Logga in → gå till `/admin`.

## Arkitektur i korthet

```
src/
  app/
    (auth)/             # login, registrera (signup)
    (shop)/             # publik konsumentsida med SiteHeader/SiteFooter
      page.tsx          # hemsida
      c/[slug]/         # kategori
      b/[slug]/         # märke
      p/[slug]/         # produktdetalj
      butik/[slug]/     # publik handlarsida
      sok/              # sök
      varukorg/         # cart
      konto/            # kundkonto + ordrar
      order/[id]/       # orderbekräftelse
      actions/          # server actions (cart, checkout)
    handlare/
      onboarding/       # registrering + Stripe Connect
      (dashboard)/      # auth-skyddad dashboard med egen sidebar
    admin/              # admin-panel (godkänn handlare, kategorier, märken)
    api/stripe/webhook/ # Stripe-webhook-endpoint
  components/
    ui/                 # shadcn-komponenter
    layout/             # SiteHeader, SiteFooter, SearchBar
    product/            # ProductCard, ProductGrid, Filters, Sort, Pagination
    cart/               # CartIndicator
  lib/
    supabase/           # browser-, server- och admin-klienter + middleware
    queries/            # delade databasförfrågningar (catalog, products)
    cart.ts             # cart-server-helpers
    stripe.ts           # Stripe-klient + platform fee-räknare
    auth.ts             # getUser/getProfile/getMerchantForUser/requireRole
    utils.ts            # formatPrice, slugify, cn …
  middleware.ts         # Refreshar Supabase-session och skyddar /handlare, /admin, /konto, /kassa
supabase/
  migrations/0001_init.sql  # alla tabeller, RLS-policies, storage bucket
scripts/
  seed.ts               # demo-data
```

### Pengaflöde (Stripe Connect)

1. Kund klickar **Gå till kassan** → server-action `startCheckoutAction` läser handlarens
   `stripe_account_id` och skapar en Checkout-session med `application_fee_amount` och
   `transfer_data.destination`.
2. Stripe tar betalt, transfererar `total − fee` direkt till handlaren och håller `fee` hos plattformen.
3. När betalningen lyckas POST:ar Stripe till `/api/stripe/webhook`. Vi verifierar signaturen,
   loggar event-ID för idempotens, skapar order + order_items, minskar lager och tömmer
   köpta varor från kundens varukorg.
4. På `account.updated` synkar vi `onboarding_complete` på handlaren.

Vid blandad varukorg (flera handlare) startas en separat Checkout-session per handlare —
en designbegränsning från Stripe (en `transfer_data.destination` per session).

## Skript

- `npm run dev` — dev-server
- `npm run build` — produktionsbygge
- `npm run start` — kör produktionsbygget
- `npm run lint` — ESLint
- `npm run typecheck` — `tsc --noEmit`
- `npm run seed` — kör seed-script (kräver `.env.local` med service role-nyckeln)

## Vad som inte ingår i fas 1

Designat i schemat men ska byggas senare:
- Bokföringsintegrationer (Fortnox, Visma)
- Lagersync mot externa system (Shopify, WooCommerce)
- POS / butikskassa
- Returer & återbetalningar via UI (kan göras manuellt i Stripe-dashboard)
- Rabattkoder, lojalitetsprogram, kampanjer
- Recensioner & wishlist
- Flerspråk (allt på svenska i fas 1)
- E-postutskick utöver Stripes egen kvittomejl

## Driftsätta på Vercel

1. `vercel link` eller importera repo via dashboarden
2. Sätt samma miljövariabler som i `.env.local` i Vercels project settings
3. I Stripe-dashboarden: skapa en webhook mot `https://din-domän.se/api/stripe/webhook` och
   peka `STRIPE_WEBHOOK_SECRET` till den nya signing-secret
4. Sätt `NEXT_PUBLIC_SITE_URL` till din produktionsdomän

Klart.
