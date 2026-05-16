import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";
import { formatPrice } from "@/lib/utils";
import { ImportDialog } from "./import-dialog";

export const metadata = { title: "Produkter" };

const statusConfig: Record<string, { label: string; variant: "success" | "muted" | "outline" | "destructive" }> = {
  active: { label: "Aktiv", variant: "success" },
  draft: { label: "Utkast", variant: "muted" },
  archived: { label: "Arkiverad", variant: "outline" },
  pending_review: { label: "Väntar granskning", variant: "destructive" },
};

export default async function MerchantProductsPage() {
  const merchant = await getMerchantForUser();
  if (!merchant) return null;
  const supabase = await createClient();

  const { data: products } = await supabase
    .from("products")
    .select("id, slug, title, status, base_price, currency, review_note, product_images(url, sort_order), product_variants(stock_qty)")
    .eq("merchant_id", merchant.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Produkter</h1>
          <p className="mt-1 text-sm text-muted-foreground">Hantera dina produkter, lager och priser.</p>
          {!merchant.approved ? (
            <p className="mt-2 max-w-xl rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Er butik är inte godkänd än. Ni kan skapa <strong>utkast</strong> — möjligheten att skicka in produkter
              för granskning låses upp när Nordmark godkänt er profil.
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <ImportDialog />
          <Button asChild>
            <Link href="/business/products/new">
              <Plus className="h-4 w-4" /> Ny produkt
            </Link>
          </Button>
        </div>
      </header>

      {products && products.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-hidden rounded-md">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Produkt</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Lager</th>
                    <th className="px-4 py-3 text-right">Pris</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => {
                    const img = (p.product_images ?? []).sort((a, b) => a.sort_order - b.sort_order)[0];
                    const stock = (p.product_variants ?? []).reduce((s, v) => s + (v.stock_qty ?? 0), 0);
                    const sc = statusConfig[p.status] ?? { label: p.status, variant: "outline" as const };
                    return (
                      <tr key={p.id} className="border-t hover:bg-secondary/50">
                        <td className="px-4 py-3">
                          <Link href={`/business/products/${p.id}`} className="flex items-center gap-3">
                            <div className="relative aspect-square h-12 w-12 overflow-hidden rounded-md bg-secondary">
                              {img ? <Image src={img.url} alt="" fill sizes="48px" className="object-cover" /> : null}
                            </div>
                            <div>
                              <span className="font-medium">{p.title}</span>
                              {p.review_note ? (
                                <p className="mt-0.5 max-w-xs text-xs text-destructive">
                                  Granskning: {p.review_note}
                                </p>
                              ) : null}
                            </div>
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={sc.variant}>{sc.label}</Badge>
                        </td>
                        <td className="px-4 py-3">{stock} st</td>
                        <td className="px-4 py-3 text-right">{formatPrice(p.base_price, p.currency)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-16 text-center">
            <p className="text-base font-medium">Du har inga produkter än</p>
            <p className="mt-2 text-sm text-muted-foreground">Skapa din första produkt och börja sälja.</p>
            <Button asChild className="mt-4">
              <Link href="/business/products/new">
                <Plus className="h-4 w-4" /> Lägg till produkt
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
