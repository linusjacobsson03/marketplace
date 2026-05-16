import Link from "next/link";
import { ArrowUpRight, AlertTriangle, Package, ShoppingBag, Truck, Undo2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResubmitApplicationForm } from "@/app/business/(dashboard)/resubmit-application-form";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Översikt" };

export default async function MerchantDashboardPage() {
  const merchant = await getMerchantForUser();
  if (!merchant) return null;
  const supabase = await createClient();

  const [
    { data: products },
    { data: ordersAll },
    { data: paidOrders },
    { count: nPending },
    { count: nPaid },
    { count: nFulfilled },
    { data: productsWithVariants },
    { count: nOpenReturns },
  ] = await Promise.all([
    supabase.from("products").select("id, status").eq("merchant_id", merchant.id),
    supabase
      .from("orders")
      .select("id, total, status, created_at, customer_email")
      .eq("merchant_id", merchant.id)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("orders")
      .select("total, fee")
      .eq("merchant_id", merchant.id)
      .in("status", ["paid", "fulfilled"]),
    supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("merchant_id", merchant.id)
      .eq("status", "pending"),
    supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("merchant_id", merchant.id)
      .eq("status", "paid"),
    supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("merchant_id", merchant.id)
      .eq("status", "fulfilled"),
    supabase
      .from("products")
      .select("id, title, slug, product_variants(id, sku, stock_qty)")
      .eq("merchant_id", merchant.id)
      .eq("status", "active"),
    supabase
      .from("merchant_return_requests")
      .select("*", { count: "exact", head: true })
      .eq("merchant_id", merchant.id)
      .in("status", ["open", "approved"]),
  ]);

  const totalRevenue = (paidOrders ?? []).reduce((s, o) => s + (o.total ?? 0), 0);
  const totalFees = (paidOrders ?? []).reduce((s, o) => s + (o.fee ?? 0), 0);
  const netRevenue = totalRevenue - totalFees;
  const orderCount = (paidOrders ?? []).length;
  const productCount = products?.length ?? 0;
  const activeCount = (products ?? []).filter((p) => p.status === "active").length;

  const lowStock: { productId: string; title: string; slug: string; sku: string; stock_qty: number }[] = [];
  for (const p of productsWithVariants ?? []) {
    const row = p as {
      id: string;
      title: string;
      slug: string;
      product_variants?: { id: string; sku: string; stock_qty: number }[];
    };
    const vars = row.product_variants ?? [];
    for (const v of vars) {
      if (v.stock_qty < 5) {
        lowStock.push({
          productId: row.id,
          title: row.title,
          slug: row.slug,
          sku: v.sku,
          stock_qty: v.stock_qty,
        });
      }
    }
  }
  lowStock.sort((a, b) => a.stock_qty - b.stock_qty);
  const lowStockTop = lowStock.slice(0, 6);

  return (
    <div className="space-y-8">
      {merchant.application_rejected_at ? (
        <ResubmitApplicationForm previousText={merchant.seller_application ?? ""} />
      ) : null}
      {!merchant.approved && !merchant.application_rejected_at ? (
        <Card className="border-blue-200 bg-blue-50/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-blue-950">Butiksansökan granskas</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-blue-900/90">
            <p>
              Ni kan använda hela panelen och jobba med utkast. <strong>Aktiva produkter</strong> visas inte på
              Nordmark förrän er profil godkänts.
            </p>
          </CardContent>
        </Card>
      ) : null}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Hej {merchant.store_name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Snabb översikt: ordrar, lager och intäkt.</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/business/products">Se produkter</Link>
          </Button>
          <Button asChild>
            <Link href="/business/products/new">Lägg till produkt</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-amber-200/80 bg-amber-50/50">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-amber-950">
              <Package className="h-4 w-4" /> Packas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl font-semibold">{nPaid ?? 0}</p>
            <p className="mt-1 text-xs text-amber-900/90">Betald — väntar packning/utskick</p>
            <Button asChild variant="link" className="mt-1 h-auto px-0 text-xs text-amber-950">
              <Link href="/business/orders?status=paid">Öppna ordrar</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Truck className="h-4 w-4" /> Väntar betalning
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl font-semibold">{nPending ?? 0}</p>
            <Button asChild variant="link" className="mt-1 h-auto px-0 text-xs">
              <Link href="/business/orders?status=pending">Visa</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Klara ordrar</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl font-semibold">{nFulfilled ?? 0}</p>
            <Button asChild variant="link" className="mt-1 h-auto px-0 text-xs">
              <Link href="/business/orders?status=fulfilled">Visa</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Undo2 className="h-4 w-4" /> Öppna returer
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl font-semibold">{nOpenReturns ?? 0}</p>
            <Button asChild variant="link" className="mt-1 h-auto px-0 text-xs">
              <Link href="/business/returns">Hantera returer</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Wallet className="h-4 w-4" /> Total intäkt
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl font-semibold">{formatPrice(netRevenue)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Efter plattformsavgifter (betald + klar)</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <ShoppingBag className="h-4 w-4" /> Ordrar
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl font-semibold">{orderCount}</p>
            <p className="mt-1 text-xs text-muted-foreground">Antal betalda eller genomförda</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Package className="h-4 w-4" /> Produkter
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl font-semibold">
              {activeCount}
              <span className="text-base text-muted-foreground"> / {productCount}</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Aktiva av totalt</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Plattformsavgifter</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl font-semibold">{formatPrice(totalFees)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Av total försäljning</p>
          </CardContent>
        </Card>
      </div>

      {lowStockTop.length > 0 ? (
        <Card className="border-orange-200/80">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-orange-600" />
              Lågt lager (&lt; 5 st)
            </CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/business/products">Till produkter</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <ul className="divide-y text-sm">
              {lowStockTop.map((row) => (
                <li key={`${row.slug}-${row.sku}`} className="flex justify-between py-2">
                  <span>
                    <Link href={`/business/products/${row.productId}`} className="font-medium hover:underline">
                      {row.title}
                    </Link>
                    <span className="text-muted-foreground"> · {row.sku}</span>
                  </span>
                  <span className="font-mono text-xs">{row.stock_qty} st</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-base">Senaste ordrar</CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/business/orders">
              Se alla <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {ordersAll && ordersAll.length > 0 ? (
            <div className="overflow-hidden rounded-md border">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2">Order</th>
                    <th className="px-4 py-2">Kund</th>
                    <th className="px-4 py-2">Status</th>
                    <th className="px-4 py-2 text-right">Belopp</th>
                  </tr>
                </thead>
                <tbody>
                  {ordersAll.map((o) => (
                    <tr key={o.id} className="border-t">
                      <td className="px-4 py-3">
                        <Link href={`/business/orders/${o.id}`} className="font-mono text-xs text-primary hover:underline">
                          {(o.id as string).slice(0, 8).toUpperCase()}
                        </Link>
                      </td>
                      <td className="px-4 py-3">{o.customer_email ?? "—"}</td>
                      <td className="px-4 py-3 capitalize">{o.status}</td>
                      <td className="px-4 py-3 text-right font-medium">{formatPrice(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-md border border-dashed py-12 text-center text-sm text-muted-foreground">
              Inga ordrar ännu — så fort du fått din första betalning visas den här.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
