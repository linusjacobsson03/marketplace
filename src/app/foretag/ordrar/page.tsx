import Link from "next/link";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Företagsordrar" };

export default async function CompanyOrdersPage() {
  const profile = await getProfile();
  if (!profile) return null;
  const supabase = await createClient();

  const { data: orders } = await supabase
    .from("orders")
    .select(
      `id, total, subtotal, fee, shipping, order_type, status, created_at, customer_email,
       merchant:merchants(store_name, slug),
       order_items(qty, unit_price, snapshot)`,
    )
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Ordrar</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Översikt över alla dina beställningar — både B2B och konsumentläge.
        </p>
      </header>

      {orders && orders.length > 0 ? (
        <div className="space-y-3">
          {orders.map((o) => {
            const merchant = o.merchant as unknown as { store_name?: string; slug?: string };
            const items = (o.order_items ?? []) as unknown as {
              qty: number;
              unit_price: number;
              snapshot: { title?: string; size?: string; color?: string };
            }[];
            return (
              <article key={o.id} className="overflow-hidden rounded-xl border bg-card">
                <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-secondary/30 px-5 py-3">
                  <div>
                    <p className="text-sm font-semibold">
                      Order <span className="font-mono text-xs">{o.id.slice(0, 8)}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(o.created_at).toLocaleString("sv-SE")} ·{" "}
                      <Link href={`/store/${merchant?.slug}`} className="hover:underline">
                        {merchant?.store_name ?? "Handlare"}
                      </Link>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {o.order_type === "wholesale" ? (
                      <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-medium text-blue-900">
                        B2B
                      </span>
                    ) : (
                      <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                        Privat
                      </span>
                    )}
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-medium text-emerald-900">
                      {o.status}
                    </span>
                  </div>
                </header>
                <ul className="divide-y">
                  {items.map((it, i) => (
                    <li key={i} className="flex items-center justify-between px-5 py-3 text-sm">
                      <div>
                        <p className="font-medium">{it.snapshot?.title ?? "Produkt"}</p>
                        <p className="text-xs text-muted-foreground">
                          {[it.snapshot?.color, it.snapshot?.size].filter(Boolean).join(" · ")} · {it.qty} st
                        </p>
                      </div>
                      <p className="font-medium">{formatPrice(it.unit_price * it.qty, "SEK")}</p>
                    </li>
                  ))}
                </ul>
                <footer className="flex items-center justify-between border-t bg-secondary/20 px-5 py-3 text-sm">
                  <span className="text-muted-foreground">
                    Frakt {formatPrice(o.shipping ?? 0, "SEK")} · Delsumma {formatPrice(o.subtotal ?? 0, "SEK")}
                  </span>
                  <span className="font-display text-lg font-semibold">{formatPrice(o.total, "SEK")}</span>
                </footer>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">
          Inga ordrar än. <Link href="/" className="underline">Börja handla</Link>.
        </div>
      )}
    </div>
  );
}
