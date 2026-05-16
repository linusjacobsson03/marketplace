import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Sparkles, Truck, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductGrid } from "@/components/product/product-grid";
import { getRootCategories, getBrands } from "@/lib/queries/catalog";
import { getFeaturedProducts } from "@/lib/queries/products";
import { createClient } from "@/lib/supabase/server";

const heroImage = "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1800&q=80";

async function getFeaturedMerchants(limit = 6) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("merchants")
    .select("id, slug, store_name, description, logo_url, banner_url")
    .eq("approved", true)
    .order("created_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}

export default async function HomePage() {
  const [categories, brands, featured, merchants] = await Promise.all([
    getRootCategories(),
    getBrands(),
    getFeaturedProducts(8),
    getFeaturedMerchants(),
  ]);

  return (
    <div className="space-y-20 pb-12">
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0">
          <Image src={heroImage} alt="" fill priority className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent" />
        </div>
        <div className="container relative flex min-h-[480px] items-center py-20 md:min-h-[640px]">
          <div className="max-w-xl text-white">
            <p className="mb-3 text-sm font-medium uppercase tracking-[0.2em] text-white/80">Vår 26</p>
            <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight md:text-6xl">
              Nordiskt mode, från handlare som bryr sig.
            </h1>
            <p className="mt-5 max-w-md text-base text-white/85 md:text-lg">
              Upptäck noggrant utvalda kollektioner från oberoende butiker — på en plats. Fri frakt över 500 kr,
              30 dagars öppet köp.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="secondary">
                <Link href="/c/dam">Handla dam</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white">
                <Link href="/c/herr">Handla herr</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="container">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            { Icon: Truck, title: "Fri frakt över 500 kr", desc: "Snabb leverans från svenska handlare" },
            { Icon: Undo2, title: "30 dagars öppet köp", desc: "Lätt och fri retur direkt till handlaren" },
            { Icon: Sparkles, title: "Unika kollektioner", desc: "Mode du inte hittar på de stora sidorna" },
          ].map(({ Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-4 rounded-xl border bg-card p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-sm text-muted-foreground">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {categories.length > 0 ? (
        <section className="container">
          <div className="mb-6 flex items-end justify-between">
            <h2 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">Shoppa per kategori</h2>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
            {categories.slice(0, 5).map((c) => (
              <Link
                key={c.id}
                href={`/c/${c.slug}`}
                className="group relative aspect-[3/4] overflow-hidden rounded-xl bg-secondary"
              >
                {c.image_url ? (
                  <Image
                    src={c.image_url}
                    alt={c.name}
                    fill
                    sizes="(min-width: 1024px) 20vw, 50vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <p className="font-display text-xl font-semibold">{c.name}</p>
                  <span className="mt-1 inline-flex items-center gap-1 text-xs">
                    Utforska <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="container">
        <h2 className="mb-4 font-display text-2xl font-semibold tracking-tight md:text-3xl">Populärt just nu</h2>
        <div className="flex flex-wrap gap-2">
          {[
            { name: "Sneakers", slug: "herr-skor-sneakers" },
            { name: "Klänningar", slug: "dam-klanningar" },
            { name: "Jeans", slug: "herr-jeans" },
            { name: "Hoodies", slug: "dam-hoodies" },
            { name: "Slipsar", slug: "herr-slipsar" },
            { name: "Solglasögon", slug: "herr-solglasogon" },
            { name: "Manschettknappar", slug: "herr-manschettknappar" },
            { name: "Handväskor", slug: "dam-handvaskor" },
            { name: "Klockor", slug: "herr-klockor" },
            { name: "Boots", slug: "dam-skor-boots" },
            { name: "Bälten", slug: "herr-balten" },
            { name: "Smycken", slug: "dam-smycken" },
            { name: "Kostymer", slug: "herr-kostymer" },
            { name: "Träningskläder", slug: "dam-traning" },
            { name: "Handdukar", slug: "hem-handdukar" },
          ].map((t) => (
            <Link
              key={t.slug}
              href={`/c/${t.slug}`}
              className="rounded-full border bg-card px-4 py-2 text-sm font-medium transition-colors hover:bg-foreground hover:text-background"
            >
              {t.name}
            </Link>
          ))}
        </div>
      </section>

      {featured.length > 0 ? (
        <section className="container">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">Nyheter just nu</h2>
              <p className="mt-1 text-sm text-muted-foreground">Senast tillkomna produkter från våra handlare</p>
            </div>
            <Button asChild variant="ghost">
              <Link href="/c/dam">
                Se allt <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
          <ProductGrid products={featured} />
        </section>
      ) : null}

      {merchants.length > 0 ? (
        <section className="container">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">Utvalda butiker</h2>
            <p className="mt-1 text-sm text-muted-foreground">Möt handlarna bakom plaggen</p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {merchants.map((m) => (
              <Link
                key={m.id}
                href={`/store/${m.slug}`}
                className="group flex overflow-hidden rounded-xl border bg-card transition-colors hover:bg-secondary/40"
              >
                <div className="relative aspect-square w-32 shrink-0 bg-secondary">
                  {m.banner_url ? (
                    <Image src={m.banner_url} alt={m.store_name} fill sizes="128px" className="object-cover" />
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col justify-center p-4">
                  <p className="font-semibold">{m.store_name}</p>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{m.description}</p>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-foreground">
                    Besök butik <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {brands.length > 0 ? (
        <section className="container">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">Populära varumärken</h2>
          </div>
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
            {brands.slice(0, 8).map((b) => (
              <Link
                key={b.id}
                href={`/b/${b.slug}`}
                className="flex h-20 items-center justify-center rounded-lg border bg-card text-sm font-semibold uppercase tracking-wide hover:bg-secondary"
              >
                {b.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="container">
        <div className="overflow-hidden rounded-2xl border bg-gradient-to-br from-foreground via-foreground to-foreground/80 p-8 text-background md:p-14">
          <div className="grid items-center gap-8 md:grid-cols-2">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.2em] text-background/70">För handlare</p>
              <h2 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
                Sälj din kollektion till tusentals modemedvetna kunder.
              </h2>
              <p className="mt-4 max-w-md text-base text-background/85">
                0 kr i månadsavgift. Vi tar bara en plattformsavgift när du säljer. Egen butikssida, automatiska
                utbetalningar via Stripe och bokföringsexport på vägen.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild size="lg" variant="secondary">
                  <Link href="/register?as=merchant">Skapa säljarkonto</Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-background/30 bg-transparent text-background hover:bg-background hover:text-foreground"
                >
                  <Link href="/business">Läs mer</Link>
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Genomsnittlig avgift", value: "8%" },
                { label: "Aktiva handlare", value: "200+" },
                { label: "Snittutbetalning", value: "2 dagar" },
                { label: "Månadsavgift", value: "0 kr" },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-background/15 bg-background/5 p-5">
                  <p className="font-display text-3xl font-semibold">{s.value}</p>
                  <p className="mt-1 text-xs text-background/70">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
