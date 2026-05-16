import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ProductReviewActions } from "./product-review-actions";
import { createAdminClient } from "@/lib/supabase/server";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata = { title: "Admin · Produkter" };

type ProductRow = {
  id: string;
  title: string;
  description: string | null;
  base_price: number;
  currency: string;
  status: string;
  created_at: string;
  merchant_id: string;
  product_images: { url: string; sort_order: number }[];
};

type MerchantRow = {
  id: string;
  store_name: string;
  slug: string;
};

export default async function AdminProductsPage() {
  const admin = createAdminClient();

  const { data: pending } = await admin
    .from("products")
    .select("id, title, description, base_price, currency, status, created_at, merchant_id, product_images(url, sort_order)")
    .eq("status", "pending_review")
    .order("created_at", { ascending: true });

  const { data: recent } = await admin
    .from("products")
    .select("id, title, description, base_price, currency, status, created_at, merchant_id, product_images(url, sort_order)")
    .in("status", ["active", "draft"])
    .order("updated_at", { ascending: false })
    .limit(30);

  const allProducts = [...(pending ?? []), ...(recent ?? [])] as ProductRow[];
  const merchantIds = [...new Set(allProducts.map((p) => p.merchant_id))];
  const { data: merchants } =
    merchantIds.length > 0
      ? await admin.from("merchants").select("id, store_name, slug").in("id", merchantIds)
      : { data: [] as MerchantRow[] };

  const merchantById = new Map((merchants ?? []).map((m) => [m.id, m as MerchantRow]));
  const pendingList = (pending ?? []) as ProductRow[];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Produkter</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Granska produkter som handlare skickat in för publicering.
        </p>
      </header>

      {pendingList.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold tracking-tight">
            Väntar granskning{" "}
            <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[11px] font-semibold text-white">
              {pendingList.length}
            </span>
          </h2>
          <div className="grid gap-4">
            {pendingList.map((p) => {
              const merchant = merchantById.get(p.merchant_id);
              const img = (p.product_images ?? []).sort((a, b) => a.sort_order - b.sort_order)[0];
              return (
                <Card key={p.id} className="border-amber-200/80 bg-amber-50/30">
                  <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex gap-4">
                      <div className="relative aspect-square h-20 w-20 shrink-0 overflow-hidden rounded-md border bg-secondary">
                        {img ? <Image src={img.url} alt="" fill sizes="80px" className="object-cover" /> : null}
                      </div>
                      <div>
                        <CardTitle className="text-base">{p.title}</CardTitle>
                        <CardDescription className="mt-0.5">
                          {merchant ? (
                            <span>
                              Butik:{" "}
                              <a
                                href={`/store/${merchant.slug}`}
                                target="_blank"
                                className="hover:underline"
                              >
                                {merchant.store_name}
                              </a>
                            </span>
                          ) : null}
                        </CardDescription>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Inskickad {formatDate(p.created_at)} · {formatPrice(p.base_price, p.currency)}
                        </p>
                      </div>
                    </div>
                    <ProductReviewActions productId={p.id} />
                  </CardHeader>
                  {p.description ? (
                    <CardContent>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Beskrivning</p>
                      <p className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap text-sm text-muted-foreground">
                        {p.description}
                      </p>
                    </CardContent>
                  ) : null}
                </Card>
              );
            })}
          </div>
        </section>
      ) : (
        <section>
          <div className="rounded-xl border border-dashed p-10 text-center">
            <p className="text-sm font-medium text-muted-foreground">Inga produkter väntar granskning just nu.</p>
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-lg font-semibold tracking-tight">Senaste produkter (alla)</h2>
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Produkt</th>
                    <th className="px-4 py-3">Butik</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Pris</th>
                    <th className="px-4 py-3">Datum</th>
                  </tr>
                </thead>
                <tbody>
                  {(recent ?? []).map((p) => {
                    const pr = p as ProductRow;
                    const merchant = merchantById.get(pr.merchant_id);
                    const img = (pr.product_images ?? []).sort((a, b) => a.sort_order - b.sort_order)[0];
                    const statusMap: Record<string, { label: string; variant: "success" | "muted" | "outline" | "destructive" }> = {
                      active: { label: "Aktiv", variant: "success" },
                      draft: { label: "Utkast", variant: "muted" },
                      archived: { label: "Arkiverad", variant: "outline" },
                      pending_review: { label: "Väntar granskning", variant: "destructive" },
                    };
                    const s = statusMap[pr.status] ?? { label: pr.status, variant: "outline" as const };
                    return (
                      <tr key={pr.id} className="border-t">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="relative aspect-square h-10 w-10 shrink-0 overflow-hidden rounded-md bg-secondary">
                              {img ? <Image src={img.url} alt="" fill sizes="40px" className="object-cover" /> : null}
                            </div>
                            <span className="font-medium">{pr.title}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{merchant?.store_name ?? "—"}</td>
                        <td className="px-4 py-3">
                          <Badge variant={s.variant}>{s.label}</Badge>
                        </td>
                        <td className="px-4 py-3">{formatPrice(pr.base_price, pr.currency)}</td>
                        <td className="px-4 py-3 text-muted-foreground">{formatDate(pr.created_at)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
