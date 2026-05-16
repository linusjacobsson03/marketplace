import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Facebook, Globe, Instagram, Store } from "lucide-react";
import { Pagination } from "@/components/product/pagination";
import { ProductGrid } from "@/components/product/product-grid";
import { SortDropdown } from "@/components/product/sort-dropdown";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { listProducts, type ProductFilter } from "@/lib/queries/products";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("merchants")
    .select("store_name, description, seo_title, seo_description, og_image_url, banner_url, logo_url")
    .eq("slug", slug)
    .maybeSingle();
  if (!data) return { title: "Butik" };
  const title = data.seo_title?.trim() || data.store_name;
  const desc = data.seo_description?.trim() || data.description?.slice(0, 160) || undefined;
  const images = data.og_image_url
    ? [data.og_image_url]
    : data.banner_url
      ? [data.banner_url]
      : data.logo_url
        ? [data.logo_url]
        : undefined;
  return {
    title,
    description: desc,
    openGraph: { title, description: desc, images },
  };
}

export default async function MerchantStorefrontPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: merchant } = await supabase
    .from("merchants")
    .select(
      `id, slug, store_name, description, logo_url, banner_url, approved,
       hero_title, hero_subtitle, about,
       contact_email, contact_phone, contact_address,
       social_instagram, social_facebook, social_tiktok, social_website,
       accent_color`,
    )
    .eq("slug", slug)
    .maybeSingle();

  if (!merchant || !merchant.approved) notFound();

  const accent = merchant.accent_color?.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/)
    ? merchant.accent_color
    : "#0F172A";

  const filter: ProductFilter = {
    merchantSlug: slug,
    page: Number(sp.page ?? 1),
    sort: (sp.sort as ProductFilter["sort"]) ?? "newest",
  };
  const { items, total } = await listProducts(filter);

  const heroTitle = merchant.hero_title?.trim() || merchant.store_name;
  const heroSubtitle = merchant.hero_subtitle?.trim() || merchant.description?.slice(0, 120) || null;

  return (
    <div style={{ ["--storefront-accent" as string]: accent } as CSSProperties}>
      <section className="relative h-56 w-full overflow-hidden bg-secondary md:h-80">
        {merchant.banner_url ? (
          <Image src={merchant.banner_url} alt={merchant.store_name} fill priority className="object-cover" />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/20" />
        <div className="container relative flex h-full flex-col justify-end pb-8 md:pb-10">
          <p className="text-xs font-medium uppercase tracking-[0.25em] text-white/80">Handlare</p>
          <h1 className="mt-2 max-w-3xl font-display text-3xl font-semibold tracking-tight text-white md:text-5xl">
            {heroTitle}
          </h1>
          {heroSubtitle ? <p className="mt-3 max-w-2xl text-sm text-white/90 md:text-base">{heroSubtitle}</p> : null}
        </div>
      </section>
      <div className="container -mt-12 md:-mt-16">
        <div className="flex flex-col items-start gap-4 rounded-2xl border bg-background p-6 shadow-sm md:flex-row md:items-center">
          <div
            className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-card text-2xl font-bold uppercase ring-2"
            style={{ borderColor: "var(--storefront-accent)", color: "var(--storefront-accent)" }}
          >
            {merchant.logo_url ? (
              <Image src={merchant.logo_url} alt={merchant.store_name} width={80} height={80} className="h-full w-full object-cover" />
            ) : (
              <Store className="h-7 w-7 text-muted-foreground" />
            )}
          </div>
          <div className="flex-1">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Butik</p>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight md:text-3xl">{merchant.store_name}</h2>
            {merchant.description ? <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{merchant.description}</p> : null}
          </div>
          <div className="text-right text-sm text-muted-foreground">
            <p>{total} produkter</p>
          </div>
        </div>

        <div className="mt-10">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold tracking-tight">Alla produkter</h2>
            <SortDropdown />
          </div>
          <ProductGrid products={items} />
          <Pagination total={total} />
        </div>

        {merchant.about?.trim() ? (
          <section className="mt-16 rounded-2xl border bg-card p-8 md:p-10">
            <h2 className="font-display text-2xl font-semibold tracking-tight">Om oss</h2>
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{merchant.about.trim()}</p>
          </section>
        ) : null}

        <section className="mt-12 grid gap-6 md:grid-cols-2">
          <CardBlock title="Kontakt">
            <ul className="space-y-2 text-sm text-muted-foreground">
              {merchant.contact_email ? (
                <li>
                  <a href={`mailto:${merchant.contact_email}`} className="hover:text-foreground hover:underline">
                    {merchant.contact_email}
                  </a>
                </li>
              ) : null}
              {merchant.contact_phone ? <li>{merchant.contact_phone}</li> : null}
              {merchant.contact_address ? (
                <li className="whitespace-pre-line">{merchant.contact_address}</li>
              ) : null}
              {!merchant.contact_email && !merchant.contact_phone && !merchant.contact_address ? (
                <li>Ingen kontaktinformation angiven.</li>
              ) : null}
            </ul>
          </CardBlock>
          <CardBlock title="Följ oss">
            <div className="flex flex-wrap gap-2">
              <SocialBtn href={merchant.social_instagram} label="Instagram" Icon={Instagram} />
              <SocialBtn href={merchant.social_facebook} label="Facebook" Icon={Facebook} />
              <SocialBtn href={merchant.social_tiktok} label="TikTok" Icon={Globe} />
              <SocialBtn href={merchant.social_website} label="Webb" Icon={Globe} />
            </div>
            {!merchant.social_instagram &&
            !merchant.social_facebook &&
            !merchant.social_tiktok &&
            !merchant.social_website ? (
              <p className="text-sm text-muted-foreground">Inga länkar angivna.</p>
            ) : null}
          </CardBlock>
        </section>

        <div className="mt-12 flex justify-center pb-12">
          <Button asChild style={{ backgroundColor: "var(--storefront-accent)", color: "#fff" }}>
            <Link href="/">Tillbaka till Nordmark</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function CardBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border bg-card p-6">
      <h3 className="font-display text-lg font-semibold tracking-tight">{title}</h3>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function SocialBtn({ href, label, Icon }: { href: string | null; label: string; Icon: typeof Instagram }) {
  if (!href?.trim()) return null;
  const raw = href.trim();
  const url = raw.startsWith("http") ? raw : raw.startsWith("@") ? `https://instagram.com/${raw.slice(1)}` : `https://${raw}`;
  return (
    <Button variant="outline" size="sm" asChild>
      <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2">
        <Icon className="h-4 w-4" />
        {label}
      </a>
    </Button>
  );
}
