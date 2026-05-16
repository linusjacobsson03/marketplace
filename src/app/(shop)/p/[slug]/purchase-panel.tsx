"use client";

import { useMemo, useState, useTransition } from "react";
import { Heart, Loader2, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn, formatPrice } from "@/lib/utils";
import { addToCartAction } from "@/app/(shop)/actions/cart";

type Variant = {
  id: string;
  sku: string;
  size: string | null;
  color: string | null;
  color_hex: string | null;
  price: number;
  stock_qty: number;
  wholesale_price: number | null;
  wholesale_min_qty: number;
};

export function ProductPurchasePanel({
  variants,
  currency,
  productTitle,
  wholesaleApproved = false,
  merchantWholesaleEnabled = false,
}: {
  variants: Variant[];
  currency: string;
  productTitle: string;
  wholesaleApproved?: boolean;
  merchantWholesaleEnabled?: boolean;
}) {
  const [pending, startTransition] = useTransition();

  const colors = useMemo(() => {
    const map = new Map<string, { color: string; hex: string | null }>();
    for (const v of variants) {
      if (v.color && !map.has(v.color)) map.set(v.color, { color: v.color, hex: v.color_hex });
    }
    return Array.from(map.values());
  }, [variants]);

  const sizes = useMemo(() => {
    const set = new Set<string>();
    for (const v of variants) if (v.size) set.add(v.size);
    return Array.from(set);
  }, [variants]);

  const [color, setColor] = useState<string | null>(colors[0]?.color ?? null);
  const [size, setSize] = useState<string | null>(null);

  const variantsForColor = color ? variants.filter((v) => v.color === color) : variants;
  const selected = variantsForColor.find((v) => v.size === size) ?? (sizes.length === 0 ? variantsForColor[0] : null);
  const inStock = selected ? selected.stock_qty > 0 : false;
  const useWholesale =
    wholesaleApproved &&
    merchantWholesaleEnabled &&
    !!selected?.wholesale_price &&
    selected.wholesale_price > 0 &&
    selected.wholesale_price < selected.price;
  const displayedPrice = useWholesale ? (selected!.wholesale_price as number) : selected?.price ?? 0;
  const minQty = useWholesale ? selected?.wholesale_min_qty ?? 1 : 1;
  const [qty, setQty] = useState(1);

  function add() {
    if (!selected) {
      toast.error("Välj storlek först");
      return;
    }
    if (!inStock) return;
    if (qty < minQty) {
      toast.error(`Minsta antal för B2B-pris är ${minQty}`);
      return;
    }
    startTransition(async () => {
      const res = await addToCartAction(selected.id, qty);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success(`${productTitle} tillagd i varukorgen`);
      }
    });
  }

  return (
    <div className="space-y-5">
      {colors.length > 1 ? (
        <div>
          <p className="mb-2 text-sm font-medium">
            Färg: <span className="font-normal text-muted-foreground">{color}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <button
                key={c.color}
                type="button"
                onClick={() => {
                  setColor(c.color);
                  setSize(null);
                }}
                aria-label={c.color}
                className={cn(
                  "h-9 w-9 rounded-full border transition-all cursor-pointer",
                  c.color === color ? "ring-2 ring-foreground ring-offset-2" : "hover:scale-105",
                )}
                style={{ backgroundColor: c.hex ?? "#ccc" }}
              />
            ))}
          </div>
        </div>
      ) : null}

      {sizes.length > 0 ? (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-medium">Storlek</p>
            <button type="button" className="text-xs text-muted-foreground underline-offset-4 hover:underline cursor-pointer">
              Storleksguide
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {sizes.map((s) => {
              const v = variantsForColor.find((v) => v.size === s);
              const available = (v?.stock_qty ?? 0) > 0;
              const active = size === s;
              return (
                <button
                  key={s}
                  type="button"
                  disabled={!available}
                  onClick={() => setSize(s)}
                  className={cn(
                    "h-11 rounded-md border text-sm font-medium transition-colors cursor-pointer",
                    active ? "border-foreground bg-foreground text-background" : "border-input hover:border-foreground",
                    !available && "cursor-not-allowed opacity-40 line-through hover:border-input",
                  )}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {useWholesale ? (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm">
          <p className="font-medium text-blue-900">B2B-pris aktivt</p>
          <p className="text-xs text-blue-800">
            Du betalar {formatPrice(displayedPrice, currency)} per styck istället för {formatPrice(selected!.price, currency)}.
            {minQty > 1 ? <> Minst {minQty} st krävs för wholesale-priset.</> : null}
          </p>
        </div>
      ) : null}

      {selected ? (
        <p className="text-xs text-muted-foreground">
          {inStock ? (
            selected.stock_qty <= 3 ? (
              <span className="text-amber-600">Bara {selected.stock_qty} kvar i lager</span>
            ) : (
              <>I lager — pris {formatPrice(displayedPrice, currency)}</>
            )
          ) : (
            <span className="text-destructive">Tillfälligt slut</span>
          )}
        </p>
      ) : null}

      <div className="flex items-stretch gap-2">
        {wholesaleApproved && merchantWholesaleEnabled ? (
          <div className="flex items-center rounded-md border">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(minQty, q - 1))}
              className="h-12 w-10 text-lg leading-none cursor-pointer hover:bg-secondary"
            >
              −
            </button>
            <input
              type="number"
              min={minQty}
              value={qty}
              onChange={(e) => setQty(Math.max(minQty, Number(e.target.value) || minQty))}
              className="h-12 w-14 border-x text-center text-sm"
            />
            <button
              type="button"
              onClick={() => setQty((q) => q + 1)}
              className="h-12 w-10 text-lg leading-none cursor-pointer hover:bg-secondary"
            >
              +
            </button>
          </div>
        ) : null}
        <Button size="xl" className="flex-1" disabled={pending || !selected || !inStock} onClick={add}>
          {pending ? <Loader2 className="animate-spin" /> : <ShoppingBag className="h-5 w-5" />}
          {inStock ? "Lägg i varukorg" : "Slut i lager"}
        </Button>
        <Button size="xl" variant="outline" aria-label="Spara">
          <Heart className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
