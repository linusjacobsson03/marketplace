import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, Loader2, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { createAdminClient } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Tack för din order!" };

async function findOrderBySession(sessionId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("orders")
    .select(
      `id, status, total, subtotal, shipping, currency, created_at, customer_email, shipping_address,
       merchant:merchants(store_name, slug),
       order_items(qty, unit_price, snapshot)`,
    )
    .eq("stripe_session_id", sessionId)
    .maybeSingle();
  return data;
}

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let order = await findOrderBySession(id);

  if (!order && id.startsWith("cs_")) {
    try {
      const session = await stripe.checkout.sessions.retrieve(id);
      if (session.payment_status === "paid") {
        order = await findOrderBySession(id);
      }
    } catch {
      // ignore
    }
  }

  if (!order) {
    return (
      <div className="container py-20 text-center">
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-muted-foreground" />
        <h1 className="mt-4 font-display text-2xl font-semibold">Vi behandlar din betalning…</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Det kan ta några sekunder. Uppdatera sidan om den inte laddas automatiskt.
        </p>
      </div>
    );
  }

  const items = (order.order_items ?? []) as Array<{
    qty: number;
    unit_price: number;
    snapshot: { title?: string; size?: string; color?: string; image?: string; product_slug?: string };
  }>;
  const merchantList = (order.merchant ?? []) as unknown as Array<{ store_name: string; slug: string }>;
  const merchant = Array.isArray(merchantList) ? merchantList[0] : (order.merchant as unknown as { store_name: string; slug: string } | null);

  return (
    <div className="container max-w-3xl py-12">
      <div className="rounded-2xl border bg-card p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight">Tack för din beställning!</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          En bekräftelse har skickats till {order.customer_email ?? "din e-post"}.
        </p>
      </div>

      <div className="mt-6 rounded-xl border bg-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Order</p>
            <p className="font-mono text-sm">{(order.id as string).slice(0, 8).toUpperCase()}</p>
          </div>
          {merchant ? (
            <div className="text-right">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Handlare</p>
              <Link href={`/store/${merchant.slug}`} className="text-sm font-medium hover:underline">
                {merchant.store_name}
              </Link>
            </div>
          ) : null}
        </div>

        <Separator className="my-5" />

        <ul className="space-y-4">
          {items.map((it, idx) => (
            <li key={idx} className="flex gap-4">
              <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-md bg-secondary">
                {it.snapshot.image ? <Image src={it.snapshot.image} alt={it.snapshot.title ?? ""} fill sizes="64px" className="object-cover" /> : null}
              </div>
              <div className="flex flex-1 items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{it.snapshot.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {[it.snapshot.color, it.snapshot.size].filter(Boolean).join(" · ")} · {it.qty} st
                  </p>
                </div>
                <p className="text-sm font-semibold">{formatPrice(it.unit_price * it.qty, order.currency)}</p>
              </div>
            </li>
          ))}
        </ul>

        <Separator className="my-5" />

        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt>Delsumma</dt>
            <dd>{formatPrice(order.subtotal, order.currency)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Frakt</dt>
            <dd>{order.shipping === 0 ? "Gratis" : formatPrice(order.shipping, order.currency)}</dd>
          </div>
          <div className="flex justify-between text-base font-semibold">
            <dt>Totalt</dt>
            <dd>{formatPrice(order.total, order.currency)}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/account/orders">
            <Package className="h-4 w-4" /> Se alla ordrar
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Fortsätt handla</Link>
        </Button>
      </div>
    </div>
  );
}
