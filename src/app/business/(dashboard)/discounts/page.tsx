import { Percent } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";
import { formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DiscountCreateForm } from "./discount-create-form";
import { discountRowAction } from "./actions";

export const metadata = { title: "Rabatter" };

export default async function MerchantDiscountsPage() {
  const merchant = await getMerchantForUser();
  if (!merchant) return null;
  const supabase = await createClient();
  const { data: codes } = await supabase
    .from("merchant_discount_codes")
    .select("id, code, percent_off, min_subtotal_kr, active, expires_at, max_redemptions, redemption_count, created_at")
    .eq("merchant_id", merchant.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-8">
      <header>
        <h1 className="flex items-center gap-2 font-display text-3xl font-semibold tracking-tight">
          <Percent className="h-8 w-8 text-muted-foreground" />
          Rabattkoder
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Kunder anger koden i varukorgen innan utcheckning (gäller första handlarens del av korgen).
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ny kod</CardTitle>
        </CardHeader>
        <CardContent>
          <DiscountCreateForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dina koder</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Kod</th>
                <th className="px-4 py-3 font-medium">%</th>
                <th className="px-4 py-3 font-medium">Min. köp</th>
                <th className="px-4 py-3 font-medium">Inlösen</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Åtgärder</th>
              </tr>
            </thead>
            <tbody>
              {codes?.length ? (
                codes.map((c) => (
                  <tr key={c.id} className="border-b border-border/60 last:border-0">
                    <td className="px-4 py-3 font-mono font-medium">{c.code}</td>
                    <td className="px-4 py-3">{c.percent_off}%</td>
                    <td className="px-4 py-3">{formatPrice(c.min_subtotal_kr)}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {c.redemption_count}
                      {c.max_redemptions != null ? ` / ${c.max_redemptions}` : ""}
                    </td>
                    <td className="px-4 py-3">
                      {c.active ? <span className="text-emerald-700">Aktiv</span> : <span className="text-muted-foreground">Av</span>}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <form action={discountRowAction} className="inline">
                        <input type="hidden" name="id" value={c.id} />
                        <input type="hidden" name="op" value="toggle" />
                        <input type="hidden" name="next" value={c.active ? "0" : "1"} />
                        <Button type="submit" variant="ghost" size="sm">
                          {c.active ? "Pausa" : "Aktivera"}
                        </Button>
                      </form>
                      <form action={discountRowAction} className="inline">
                        <input type="hidden" name="id" value={c.id} />
                        <input type="hidden" name="op" value="delete" />
                        <Button type="submit" variant="ghost" size="sm" className="text-destructive">
                          Ta bort
                        </Button>
                      </form>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                    Inga rabattkoder ännu.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
