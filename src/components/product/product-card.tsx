"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/utils";
import { getEffectiveProductMinPrice } from "@/lib/pricing";
import type { ProductCardData } from "@/lib/queries/products";

export function ProductCard({
  product,
  wholesaleApproved = false,
}: {
  product: ProductCardData;
  wholesaleApproved?: boolean;
}) {
  const primary = product.images[0];
  const secondary = product.images[1];
  const effective = getEffectiveProductMinPrice(
    { base_price: product.base_price },
    product.variants,
    {
      wholesaleApproved,
      merchantWholesaleEnabled: product.merchant?.wholesale_enabled ?? false,
    },
  );
  const minVariantPrice = effective.price;
  const hasDiscount = minVariantPrice < product.base_price;
  const isWholesale = effective.mode === "wholesale";
  const colors = Array.from(
    new Map(
      product.variants
        .filter((v) => v.color && v.color_hex)
        .map((v) => [v.color, v.color_hex] as const),
    ).entries(),
  );

  return (
    <Link href={`/p/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-secondary">
        {primary ? (
          <>
            <Image
              src={primary.url}
              alt={primary.alt_text ?? product.title}
              fill
              sizes="(min-width: 1280px) 22vw, (min-width: 768px) 33vw, 50vw"
              className="object-cover transition-opacity duration-300 group-hover:opacity-0"
            />
            {secondary ? (
              <Image
                src={secondary.url}
                alt={secondary.alt_text ?? product.title}
                fill
                sizes="(min-width: 1280px) 22vw, (min-width: 768px) 33vw, 50vw"
                className="object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
            ) : null}
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
            Ingen bild
          </div>
        )}

        {isWholesale ? (
          <Badge className="absolute left-3 top-3 rounded-md bg-blue-600 uppercase tracking-wide text-white hover:bg-blue-600">
            B2B-pris
          </Badge>
        ) : hasDiscount ? (
          <Badge variant="sale" className="absolute left-3 top-3 rounded-md uppercase tracking-wide">
            Rea
          </Badge>
        ) : null}

        <button
          type="button"
          aria-label="Lägg till i favoriter"
          className="absolute right-3 top-3 hidden h-9 w-9 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm backdrop-blur transition-colors hover:bg-background group-hover:flex cursor-pointer"
          onClick={(e) => {
            e.preventDefault();
          }}
        >
          <Heart className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 space-y-1">
        {product.brand?.name ? (
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{product.brand.name}</p>
        ) : null}
        <p className="line-clamp-1 text-sm font-medium text-foreground">{product.title}</p>
        <div className="flex items-center gap-2">
          <span
            className={
              isWholesale
                ? "text-sm font-semibold text-blue-700"
                : hasDiscount
                  ? "text-sm font-semibold text-[hsl(var(--sale))]"
                  : "text-sm font-semibold"
            }
          >
            {formatPrice(minVariantPrice, product.currency)}
          </span>
          {hasDiscount ? (
            <span className="text-xs text-muted-foreground line-through">
              {formatPrice(product.base_price, product.currency)}
            </span>
          ) : null}
          {isWholesale && effective.savingsPercent > 0 ? (
            <span className="text-xs font-medium text-blue-700">−{effective.savingsPercent}%</span>
          ) : null}
        </div>
        {colors.length > 1 ? (
          <div className="flex items-center gap-1 pt-1">
            {colors.slice(0, 5).map(([name, hex]) => (
              <span
                key={name}
                title={name ?? ""}
                className="inline-block h-3 w-3 rounded-full border border-border"
                style={{ backgroundColor: hex ?? undefined }}
              />
            ))}
            {colors.length > 5 ? <span className="text-xs text-muted-foreground">+{colors.length - 5}</span> : null}
          </div>
        ) : null}
      </div>
    </Link>
  );
}
