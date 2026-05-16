import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";
import { formatDateTime, formatPrice } from "@/lib/utils";
import { updateReturnNoteAction, updateReturnStatusAction } from "../actions";
import type { MerchantReturnStatus } from "@/lib/supabase/types";

const STATUS_NEXT: { label: string; value: MerchantReturnStatus }[] = [
  { label: "Godkänn", value: "approved" },
  { label: "Mottagen", value: "received" },
  { label: "Stäng", value: "closed" },
  { label: "Avvisa", value: "rejected" },
];

export default async function ReturnDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const merchant = await getMerchantForUser();
  if (!merchant) notFound();

  const supabase = await createClient();
  const { data: r } = await supabase
    .from("merchant_return_requests")
    .select(
      "id, status, reason, merchant_note, created_at, updated_at, orders:orders(id, customer_email, total, currency, status)",
    )
    .eq("id", id)
    .eq("merchant_id", merchant.id)
    .maybeSingle();

  if (!r) notFound();
  const rawOrder = r.orders as
    | {
        id: string;
        customer_email: string | null;
        total: number;
        currency: string;
        status: string;
      }
    | {
        id: string;
        customer_email: string | null;
        total: number;
        currency: string;
        status: string;
      }[]
    | null;
  const order = Array.isArray(rawOrder) ? rawOrder[0] : rawOrder;

  return (
    <div className="space-y-6">
      <Link href="/business/returns" className="text-sm text-muted-foreground hover:text-foreground">
        ← Alla returer
      </Link>
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Retur #{r.id.slice(0, 8)}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Skapad {formatDateTime(r.created_at)}</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Order</CardTitle>
        </CardHeader>
        <CardContent className="text-sm">
          {order ? (
            <div className="space-y-1">
              <p>
                <Link href={`/business/orders/${order.id}`} className="text-primary hover:underline">
                  Öppna order {order.id.slice(0, 8)}
                </Link>
              </p>
              <p className="text-muted-foreground">{order.customer_email ?? "—"}</p>
              <p>{formatPrice(order.total, order.currency)} · status {order.status}</p>
            </div>
          ) : (
            <p>—</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Status: {r.status}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {STATUS_NEXT.map((s) => (
            <form key={s.value} action={updateReturnStatusAction}>
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="status" value={s.value} />
              <Button type="submit" variant="outline" size="sm">
                {s.label}
              </Button>
            </form>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Anteckningar</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {r.reason ? (
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">Kund / intern orsak</p>
              <p className="mt-1 whitespace-pre-wrap text-sm">{r.reason}</p>
            </div>
          ) : null}
          <form action={updateReturnNoteAction} className="space-y-2">
            <input type="hidden" name="id" value={r.id} />
            <Label htmlFor="merchant_note">Handlaranteckning</Label>
            <Textarea id="merchant_note" name="merchant_note" rows={3} defaultValue={r.merchant_note ?? ""} />
            <Button type="submit" size="sm">
              Spara anteckning
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
