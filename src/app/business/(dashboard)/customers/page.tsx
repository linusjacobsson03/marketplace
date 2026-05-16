import Link from "next/link";
import { Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getMerchantForUser } from "@/lib/auth";
import { listMerchantCustomers } from "@/lib/queries/merchant-customers";
import { customerDetailPath } from "@/lib/merchant-customer-id";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Kunder" };

export default async function MerchantCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string }>;
}) {
  const merchant = await getMerchantForUser();
  if (!merchant) return null;
  const sp = await searchParams;
  const q = sp.q;
  const sort = sp.sort === "orders" || sp.sort === "recent" ? sp.sort : "spend";
  const rows = await listMerchantCustomers(merchant.id, { q, sort });

  const sortLink = (v: "spend" | "orders" | "recent") => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (v !== "spend") p.set("sort", v);
    const qs = p.toString();
    return `/business/customers${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-3xl font-semibold tracking-tight">
          <Users className="h-8 w-8 text-muted-foreground" />
          Kunder
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">Aggregerat från betalda ordrar i din butik.</p>
      </div>

      <form className="flex flex-wrap gap-3" method="get" action="/business/customers">
        <Input name="q" placeholder="Sök e-post eller namn" defaultValue={q} className="max-w-sm" />
        {sort !== "spend" ? <input type="hidden" name="sort" value={sort} /> : null}
        <button type="submit" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          Sök
        </button>
      </form>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link
          href={sortLink("spend")}
          className={sort === "spend" ? "font-semibold underline" : "text-muted-foreground hover:text-foreground"}
        >
          Högst omsättning
        </Link>
        <span className="text-muted-foreground">·</span>
        <Link
          href={sortLink("orders")}
          className={sort === "orders" ? "font-semibold underline" : "text-muted-foreground hover:text-foreground"}
        >
          Flest ordrar
        </Link>
        <span className="text-muted-foreground">·</span>
        <Link
          href={sortLink("recent")}
          className={sort === "recent" ? "font-semibold underline" : "text-muted-foreground hover:text-foreground"}
        >
          Senast beställt
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{rows.length} kunder</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Kund</th>
                <th className="px-4 py-3 font-medium">Ordrar</th>
                <th className="px-4 py-3 font-medium">Totalt</th>
                <th className="px-4 py-3 font-medium">Första</th>
                <th className="px-4 py-3 font-medium">Senaste</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                    Inga kunder ännu.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={`${r.userId ?? ""}-${r.email ?? ""}`} className="border-b border-border/60 last:border-0">
                    <td className="px-4 py-3">
                      <Link
                        href={customerDetailPath(r.userId, r.email)}
                        className="font-medium text-primary hover:underline"
                      >
                        {r.displayName ?? r.email ?? (r.userId ? `Konto ${r.userId.slice(0, 8)}…` : "—")}
                      </Link>
                      {r.email ? <p className="text-xs text-muted-foreground">{r.email}</p> : null}
                    </td>
                    <td className="px-4 py-3">{r.orderCount}</td>
                    <td className="px-4 py-3">{formatPrice(r.totalSpend)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{new Date(r.firstAt).toLocaleDateString("sv-SE")}</td>
                    <td className="px-4 py-3 text-muted-foreground">{new Date(r.lastAt).toLocaleDateString("sv-SE")}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
