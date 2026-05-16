import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createAdminClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Admin · Översikt" };

export default async function AdminOverviewPage() {
  const admin = createAdminClient();
  const [
    { count: merchantsCount },
    { count: pendingMerchants },
    { count: productsCount },
    { count: ordersCount },
    { data: revenue },
  ] = await Promise.all([
    admin.from("merchants").select("id", { count: "exact", head: true }),
    admin.from("merchants").select("id", { count: "exact", head: true }).eq("approved", false),
    admin.from("products").select("id", { count: "exact", head: true }),
    admin.from("orders").select("id", { count: "exact", head: true }).in("status", ["paid", "fulfilled"]),
    admin.from("orders").select("fee, total").in("status", ["paid", "fulfilled"]),
  ]);

  const totalFees = (revenue ?? []).reduce((s, o) => s + (o.fee ?? 0), 0);
  const totalGmv = (revenue ?? []).reduce((s, o) => s + (o.total ?? 0), 0);

  const cards = [
    { label: "GMV", value: formatPrice(totalGmv) },
    { label: "Plattformsavgifter", value: formatPrice(totalFees) },
    { label: "Handlare", value: String(merchantsCount ?? 0) },
    { label: "Väntar godkännande", value: String(pendingMerchants ?? 0) },
    { label: "Produkter", value: String(productsCount ?? 0) },
    { label: "Ordrar", value: String(ordersCount ?? 0) },
  ];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Översikt</h1>
        <p className="mt-1 text-sm text-muted-foreground">Plattformens nyckeltal i realtid.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{c.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-display text-3xl font-semibold">{c.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
