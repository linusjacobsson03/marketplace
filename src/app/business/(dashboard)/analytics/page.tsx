import Link from "next/link";
import { BarChart3, Download } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SalesBarChart } from "@/components/merchant/sales-bar-chart";
import { getMerchantForUser } from "@/lib/auth";
import { getMerchantAnalytics } from "@/lib/queries/merchant-analytics";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Analys" };

export default async function MerchantAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const merchant = await getMerchantForUser();
  if (!merchant) return null;
  const sp = await searchParams;
  const from = sp.from;
  const to = sp.to;
  const a = await getMerchantAnalytics(merchant.id, { from, to });

  const exportHref = `/business/analytics/export?from=${encodeURIComponent(a.fromDay)}&to=${encodeURIComponent(a.toDay)}`;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 font-display text-3xl font-semibold tracking-tight">
            <BarChart3 className="h-8 w-8 text-muted-foreground" />
            Analys
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Period {a.fromDay} – {a.toDay}. Betalda och genomförda ordrar.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href={exportHref}>
            <Download className="mr-2 h-4 w-4" />
            CSV ordrar
          </Link>
        </Button>
      </div>

      <form className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-4" method="get" action="/business/analytics">
        <div className="space-y-1">
          <Label htmlFor="from">Från</Label>
          <Input id="from" name="from" type="date" defaultValue={a.fromDay} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="to">Till</Label>
          <Input id="to" name="to" type="date" defaultValue={a.toDay} />
        </div>
        <Button type="submit">Uppdatera</Button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Försäljning</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl font-semibold">{formatPrice(a.revenueWindow)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Antal ordrar</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl font-semibold">{a.ordersWindow}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Snittordervärde (AOV)</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl font-semibold">{formatPrice(a.aovWindow)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Återkommande kunder</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl font-semibold">{a.returningPct}%</p>
            <p className="mt-1 text-xs text-muted-foreground">Inom vald period</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Försäljning per dag</CardTitle>
          </CardHeader>
          <CardContent>
            <SalesBarChart data={a.daily} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Topp 5 produkter</CardTitle>
          </CardHeader>
          <CardContent>
            {a.topProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground">Ingen försäljning ännu i perioden.</p>
            ) : (
              <ul className="space-y-3 text-sm">
                {a.topProducts.map((p) => (
                  <li key={p.slug} className="flex justify-between gap-3 border-b border-border/60 pb-2 last:border-0">
                    <span className="font-medium">{p.title}</span>
                    <span className="shrink-0 text-muted-foreground">
                      {p.units} st · {formatPrice(p.revenue)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Försäljning per kategori</CardTitle>
          </CardHeader>
          <CardContent>
            {a.topCategories.length === 0 ? (
              <p className="text-sm text-muted-foreground">Ingen kategoridata.</p>
            ) : (
              <ul className="space-y-3 text-sm">
                {a.topCategories.map((c) => (
                  <li key={c.name} className="flex justify-between gap-3 border-b border-border/60 pb-2 last:border-0">
                    <span className="font-medium">{c.name}</span>
                    <span className="shrink-0 text-muted-foreground">{formatPrice(c.revenue)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
