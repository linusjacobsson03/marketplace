import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { CartLineItem } from "./cart-line-item";
import { CartDiscountForm } from "./cart-discount-form";
import { CheckoutButton } from "./checkout-button";
import { getCartLines } from "@/lib/cart";
import { getCheckoutDiscount } from "@/lib/checkout-discount-cookie";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Varukorg" };

export default async function CartPage() {
  const { items } = await getCartLines();

  if (items.length === 0) {
    return (
      <div className="container py-20 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-muted-foreground" />
        <h1 className="mt-4 font-display text-2xl font-semibold">Din varukorg är tom</h1>
        <p className="mt-2 text-sm text-muted-foreground">Upptäck nya kollektioner från våra handlare.</p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/">Börja handla</Link>
        </Button>
      </div>
    );
  }

  const groupedByMerchant = new Map<string, typeof items>();
  for (const it of items) {
    const key = it.variant.product.merchant?.id ?? "okänd";
    const arr = groupedByMerchant.get(key) ?? [];
    arr.push(it);
    groupedByMerchant.set(key, arr);
  }

  const applied = await getCheckoutDiscount();
  const firstEntry = [...groupedByMerchant.entries()][0];
  const firstMid = firstEntry?.[0] ?? "";
  const firstLines = firstEntry?.[1] ?? [];

  function effectiveUnit(it: (typeof items)[number]) {
    if (
      it.price_mode === "wholesale" &&
      it.variant.wholesale_price &&
      it.variant.wholesale_price > 0
    ) {
      return it.variant.wholesale_price;
    }
    return it.variant.price;
  }
  const subtotal = items.reduce((sum, it) => sum + it.qty * effectiveUnit(it), 0);
  const retailSubtotal = items.reduce((sum, it) => sum + it.qty * it.variant.price, 0);
  const wholesaleSavings = retailSubtotal - subtotal;
  const subFirst = firstLines.reduce((sum, it) => sum + it.qty * effectiveUnit(it), 0);
  const discPreview =
    applied && firstMid && applied.merchantId === firstMid ? Math.floor((subFirst * applied.percentOff) / 100) : 0;
  const subtotalAfterDisc = subtotal - discPreview;
  const shipping = subtotalAfterDisc >= 500 ? 0 : 49;
  const total = subtotalAfterDisc + shipping;
  const currency = items[0]?.variant.product.currency ?? "SEK";
  const hasWholesale = items.some((i) => i.price_mode === "wholesale");

  return (
    <div className="container py-10">
      <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">Varukorg</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {items.length} {items.length === 1 ? "artikel" : "artiklar"} från {groupedByMerchant.size}{" "}
        {groupedByMerchant.size === 1 ? "handlare" : "handlare"}
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          {Array.from(groupedByMerchant.entries()).map(([mid, lines]) => {
            const merchant = lines[0].variant.product.merchant;
            return (
              <section key={mid} className="rounded-xl border">
                <header className="flex items-center justify-between border-b px-5 py-3">
                  <p className="text-sm font-semibold">
                    {merchant ? (
                      <Link href={`/store/${merchant.slug}`} className="hover:underline">
                        {merchant.store_name}
                      </Link>
                    ) : (
                      "Okänd handlare"
                    )}
                  </p>
                  <span className="text-xs text-muted-foreground">
                    {lines.length} {lines.length === 1 ? "vara" : "varor"}
                  </span>
                </header>
                <ul className="divide-y">
                  {lines.map((line) => (
                    <CartLineItem key={line.id} line={line} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        <aside className="lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-xl border bg-card p-6">
            <h2 className="text-base font-semibold">Sammanfattning</h2>
            <dl className="mt-4 space-y-2 text-sm">
              {hasWholesale ? (
                <>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Ordinarie pris</dt>
                    <dd className="text-muted-foreground line-through">
                      {formatPrice(retailSubtotal, currency)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-blue-700">
                    <dt>B2B-rabatt</dt>
                    <dd>−{formatPrice(wholesaleSavings, currency)}</dd>
                  </div>
                </>
              ) : null}
              <div className="flex justify-between">
                <dt>Delsumma</dt>
                <dd>{formatPrice(subtotal, currency)}</dd>
              </div>
              {discPreview > 0 ? (
                <div className="flex justify-between text-emerald-800">
                  <dt>Rabattkod</dt>
                  <dd>−{formatPrice(discPreview, currency)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between text-sm font-medium">
                <dt>Att betala (varor)</dt>
                <dd>{formatPrice(subtotalAfterDisc, currency)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Frakt</dt>
                <dd>{shipping === 0 ? "Gratis" : formatPrice(shipping, currency)}</dd>
              </div>
              {subtotalAfterDisc < 500 ? (
                <p className="rounded-md bg-secondary px-3 py-2 text-xs text-muted-foreground">
                  Lägg till {formatPrice(500 - subtotalAfterDisc, currency)} till för fri frakt
                </p>
              ) : null}
            </dl>
            <Separator className="my-4" />
            <div className="flex items-baseline justify-between">
              <span className="text-base font-semibold">Totalt</span>
              <span className="font-display text-2xl font-semibold">{formatPrice(total, currency)}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Inkl. moms</p>

            <CartDiscountForm hasApplied={!!(applied && firstMid && applied.merchantId === firstMid)} />

            <CheckoutButton />

            {groupedByMerchant.size > 1 ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Din order delas upp i en betalning per handlare. Du checkar ut den första nu och därefter den nästa.
              </p>
            ) : null}

            <div className="mt-5 flex items-center gap-3 text-xs text-muted-foreground">
              <Image
                src="https://cdn.simpleicons.org/stripe/635BFF"
                alt="Stripe"
                width={48}
                height={20}
                unoptimized
              />
              <span>Trygg betalning via Stripe</span>
            </div>
          </div>

          <Button asChild variant="outline" className="mt-3 w-full">
            <Link href="/">
              Fortsätt handla <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </aside>
      </div>
    </div>
  );
}
