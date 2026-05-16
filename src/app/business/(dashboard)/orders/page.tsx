import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";
import type { OrderStatus } from "@/lib/supabase/types";
import { OrderFilterTabs } from "./order-filter-tabs";
import { MerchantOrderListRow } from "./order-list-row";

export const metadata = { title: "Ordrar" };

const VALID: OrderStatus[] = ["pending", "paid", "fulfilled", "cancelled"];

export default async function MerchantOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const merchant = await getMerchantForUser();
  if (!merchant) return null;
  const sp = await searchParams;
  const raw = sp.status;
  const statusFilter = raw && VALID.includes(raw as OrderStatus) ? (raw as OrderStatus) : null;

  const supabase = await createClient();
  let q = supabase
    .from("orders")
    .select(
      "id, status, total, currency, customer_email, created_at, packed_at, shipped_at",
    )
    .eq("merchant_id", merchant.id)
    .order("created_at", { ascending: false });

  if (statusFilter) q = q.eq("status", statusFilter);
  const { data: orders } = await q;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Ordrar</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Filtrera på läge: väntar betalning, packas (betald men inte utskickad), klara eller avbrutna. Öppna en order
          för rader, adress och åtgärder.
        </p>
      </header>

      <OrderFilterTabs active={statusFilter} />

      {orders && orders.length > 0 ? (
        <div className="space-y-3">
          {orders.map((order) => (
            <MerchantOrderListRow
              key={order.id}
              order={
                order as {
                  id: string;
                  status: OrderStatus;
                  total: number;
                  currency: string;
                  customer_email: string | null;
                  created_at: string;
                  packed_at: string | null;
                  shipped_at: string | null;
                }
              }
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-16 text-center">
            <p className="text-base font-medium">Inga ordrar i den här vyn</p>
            <p className="mt-2 text-sm text-muted-foreground">Byt filter eller kom tillbaka när du fått ordrar.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
