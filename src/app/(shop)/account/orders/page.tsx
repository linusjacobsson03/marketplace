import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata = { title: "Mina ordrar" };

export default async function CustomerOrdersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: orders } = await supabase
    .from("orders")
    .select(
      `id, total, currency, status, created_at,
       merchant:merchants(store_name, slug),
       order_items(qty, snapshot, unit_price)`,
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Mina ordrar</h1>
      </header>

      {orders && orders.length > 0 ? (
        <div className="space-y-4">
          {orders.map((o) => {
            const items = (o.order_items ?? []) as Array<{
              qty: number;
              unit_price: number;
              snapshot: { title?: string; size?: string; color?: string; product_slug?: string };
            }>;
            const merchantList = (o.merchant ?? []) as unknown as Array<{ store_name: string; slug: string }>;
            const merchant = Array.isArray(merchantList) ? merchantList[0] : (o.merchant as unknown as { store_name: string; slug: string } | null);
            return (
              <Card key={o.id}>
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs uppercase text-muted-foreground">#{o.id.slice(0, 8)}</p>
                      <p className="mt-1 text-sm">
                        {merchant ? (
                          <Link href={`/store/${merchant.slug}`} className="font-medium hover:underline">
                            {merchant.store_name}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">{formatDate(o.created_at)}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant={o.status === "fulfilled" ? "success" : o.status === "paid" ? "default" : "muted"}>
                        {o.status}
                      </Badge>
                      <p className="mt-2 font-display text-lg font-semibold">{formatPrice(o.total, o.currency)}</p>
                    </div>
                  </div>
                  <ul className="mt-4 space-y-1 text-sm">
                    {items.map((it, idx) => (
                      <li key={idx} className="flex justify-between gap-3">
                        <span>
                          {it.qty} ×{" "}
                          {it.snapshot.product_slug ? (
                            <Link href={`/p/${it.snapshot.product_slug}`} className="hover:underline">
                              {it.snapshot.title}
                            </Link>
                          ) : (
                            it.snapshot.title
                          )}
                          {it.snapshot.color || it.snapshot.size ? (
                            <span className="text-muted-foreground"> ({[it.snapshot.color, it.snapshot.size].filter(Boolean).join(" / ")})</span>
                          ) : null}
                        </span>
                        <span>{formatPrice(it.unit_price * it.qty, o.currency)}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="py-16 text-center">
            <p className="text-base font-medium">Inga ordrar ännu</p>
            <p className="mt-2 text-sm text-muted-foreground">Dina köp visas här.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
