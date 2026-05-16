import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ShieldCheck, Truck, Undo2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ProductPurchasePanel } from "./purchase-panel";
import { ProductGallery } from "./product-gallery";
import { getProductBySlug } from "@/lib/queries/products";
import { formatPrice } from "@/lib/utils";
import { getProfile, isWholesaleApproved } from "@/lib/auth";
import { getEffectiveProductMinPrice } from "@/lib/pricing";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return { title: "Produkt" };
  const brandSuffix = p.brand ? ` · ${p.brand.name}` : "";
  const title = (p.seo_title?.trim() || `${p.title}${brandSuffix}`).trim();
  const descRaw = p.seo_description?.trim() || p.description?.slice(0, 160);
  const description = descRaw?.trim() || undefined;
  const sorted = [...p.product_images].sort((a, b) => a.sort_order - b.sort_order);
  const og = p.og_image_url?.trim() || sorted[0]?.url;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: og ? [{ url: og }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const profile = await getProfile();
  const wholesaleApproved = isWholesaleApproved(profile);
  const merchantWholesaleEnabled = product.merchant?.wholesale_enabled ?? false;
  const effective = getEffectiveProductMinPrice(
    { base_price: product.base_price },
    product.product_variants,
    { wholesaleApproved, merchantWholesaleEnabled },
  );
  const minPrice = effective.price;
  const retailMinPrice = Math.min(...product.product_variants.map((v) => v.price), product.base_price);
  const hasDiscount = minPrice < product.base_price;
  const isWholesale = effective.mode === "wholesale";
  const sortedImages = [...product.product_images].sort((a, b) => a.sort_order - b.sort_order);

  const appUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const firstImage = sortedImages[0]?.url;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description ?? undefined,
    image: firstImage ?? undefined,
    brand: product.brand ? { "@type": "Brand", name: product.brand.name } : undefined,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: product.currency ?? "SEK",
      lowPrice: minPrice,
      highPrice: product.base_price,
      availability: product.product_variants.some((v) => v.stock_qty > 0)
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `${appUrl}/p/${product.slug}`,
      seller: product.merchant ? { "@type": "Organization", name: product.merchant.store_name } : undefined,
    },
  };

  return (
    <div className="container py-6 md:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <nav aria-label="Brödsmulor" className="mb-4 flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Start
        </Link>
        <ChevronRight className="h-3 w-3" />
        {product.category ? (
          <>
            <Link href={`/c/${product.category.slug}`} className="hover:text-foreground">
              {product.category.name}
            </Link>
            <ChevronRight className="h-3 w-3" />
          </>
        ) : null}
        <span className="text-foreground">{product.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <ProductGallery images={sortedImages} title={product.title} />

        <div className="space-y-6 lg:sticky lg:top-32 lg:self-start">
          <div>
            {product.brand ? (
              <Link
                href={`/b/${product.brand.slug}`}
                className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground"
              >
                {product.brand.name}
              </Link>
            ) : null}
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight md:text-4xl">{product.title}</h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span
                className={
                  isWholesale
                    ? "text-2xl font-semibold text-blue-700"
                    : hasDiscount
                      ? "text-2xl font-semibold text-[hsl(var(--sale))]"
                      : "text-2xl font-semibold"
                }
              >
                {formatPrice(minPrice, product.currency)}
              </span>
              {isWholesale ? (
                <>
                  <span className="text-base text-muted-foreground line-through">
                    {formatPrice(retailMinPrice, product.currency)}
                  </span>
                  <Badge className="bg-blue-600 hover:bg-blue-600">B2B</Badge>
                </>
              ) : hasDiscount ? (
                <>
                  <span className="text-base text-muted-foreground line-through">
                    {formatPrice(product.base_price, product.currency)}
                  </span>
                  <Badge variant="sale">Rea</Badge>
                </>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {isWholesale ? "Företagskund — wholesale-pris" : "Inkl. moms · Frakt beräknas i kassan"}
            </p>
          </div>

          {product.merchant ? (
            <Link
              href={`/store/${product.merchant.slug}`}
              className="flex items-center gap-3 rounded-lg border bg-secondary/40 p-3 transition-colors hover:bg-secondary"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-background text-sm font-semibold uppercase">
                {product.merchant.store_name.slice(0, 2)}
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold">{product.merchant.store_name}</p>
                <p className="text-xs text-muted-foreground">Sålt av handlare på Nordmark</p>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          ) : null}

          <ProductPurchasePanel
            variants={product.product_variants}
            currency={product.currency}
            productTitle={product.title}
            wholesaleApproved={wholesaleApproved}
            merchantWholesaleEnabled={merchantWholesaleEnabled}
          />

          <div className="grid grid-cols-3 gap-3 border-y py-4">
            {[
              { Icon: Truck, text: "Fri frakt över 500 kr" },
              { Icon: Undo2, text: "30 dagars öppet köp" },
              { Icon: ShieldCheck, text: "Trygg betalning" },
            ].map(({ Icon, text }) => (
              <div key={text} className="flex flex-col items-center gap-1.5 text-center">
                <Icon className="h-5 w-5 text-muted-foreground" />
                <span className="text-[11px] text-muted-foreground">{text}</span>
              </div>
            ))}
          </div>

          {product.description ? (
            <section>
              <h2 className="text-sm font-semibold uppercase tracking-wide">Produktbeskrivning</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted-foreground">{product.description}</p>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
