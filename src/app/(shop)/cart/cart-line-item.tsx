"use client";

import Image from "next/image";
import Link from "next/link";
import { useTransition } from "react";
import { Loader2, Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";
import { removeCartItemAction, updateCartItemAction } from "@/app/(shop)/actions/cart";
import type { CartLine } from "@/lib/cart";

export function CartLineItem({ line }: { line: CartLine }) {
  const [pending, startTransition] = useTransition();
  const image = line.variant.product.product_images?.sort((a, b) => a.sort_order - b.sort_order)[0];
  const isWholesale =
    line.price_mode === "wholesale" && line.variant.wholesale_price && line.variant.wholesale_price > 0;
  const unit = isWholesale ? (line.variant.wholesale_price as number) : line.variant.price;
  const retailUnit = line.variant.price;

  return (
    <li className="flex gap-4 p-5">
      <Link
        href={`/p/${line.variant.product.slug}`}
        className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-md bg-secondary"
      >
        {image ? (
          <Image src={image.url} alt={line.variant.product.title} fill sizes="96px" className="object-cover" />
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Link href={`/p/${line.variant.product.slug}`} className="text-sm font-medium hover:underline">
              {line.variant.product.title}
            </Link>
            <p className="mt-1 text-xs text-muted-foreground">
              {[line.variant.color, line.variant.size].filter(Boolean).join(" · ") || line.variant.sku}
            </p>
            {isWholesale ? (
              <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-blue-700">
                B2B-pris
              </p>
            ) : null}
          </div>
          <div className="text-right">
            <p className={isWholesale ? "text-sm font-semibold text-blue-700" : "text-sm font-semibold"}>
              {formatPrice(unit * line.qty, line.variant.product.currency)}
            </p>
            {isWholesale && retailUnit > unit ? (
              <p className="text-xs text-muted-foreground line-through">
                {formatPrice(retailUnit * line.qty, line.variant.product.currency)}
              </p>
            ) : null}
          </div>
        </div>
        <div className="mt-auto flex items-center justify-between pt-3">
          <div className="inline-flex items-center rounded-md border">
            <button
              type="button"
              aria-label="Minska antal"
              disabled={pending}
              onClick={() => startTransition(() => updateCartItemAction(line.id, line.qty - 1))}
              className="flex h-8 w-8 items-center justify-center hover:bg-secondary cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-8 text-center text-sm">{line.qty}</span>
            <button
              type="button"
              aria-label="Öka antal"
              disabled={pending || line.qty >= line.variant.stock_qty}
              onClick={() => startTransition(() => updateCartItemAction(line.id, line.qty + 1))}
              className="flex h-8 w-8 items-center justify-center hover:bg-secondary cursor-pointer disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() => startTransition(() => removeCartItemAction(line.id))}
          >
            {pending ? <Loader2 className="animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Ta bort
          </Button>
        </div>
      </div>
    </li>
  );
}
