import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { FulfillButton } from "../fulfill-button";
import { PackButton } from "../pack-button";
import { ShippingLabelPanel } from "../shipping-label-panel";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";
import { orderPipelineLabel, orderStatusBadgeVariant } from "@/lib/merchant-order-copy";
import { formatDateTime, formatPrice } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: `Order ${id.slice(0, 8)}` };
}

export default async function MerchantOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const merchant = await getMerchantForUser();
  if (!merchant) notFound();

  const supabase = await createClient();
  const { data: order } = await supabase
    .from("orders")
    .select(
      `id, status, total, fee, subtotal, shipping, currency, customer_email, created_at, fulfilled_at, packed_at, shipped_at, shipping_address, discount_amount_kr, tracking_number, carrier, label_id,
       order_items(qty, unit_price, snapshot)`,
    )
    .eq("id", id)
    .eq("merchant_id", merchant.id)
    .maybeSingle();

  if (!order) notFound();

  // Fetch label if one exists
  const labelId = (order as Record<string, unknown>).label_id as string | null;
  const { data: shippingLabel } = labelId
    ? await supabase.from("shipping_labels").select("id, tracking_number, carrier, demo_mode").eq("id", labelId).maybeSingle()
    : { data: null };

  // Check if merchant has configured sender address
  const { data: merchantData } = await supabase.from("merchants").select("sender_street, sender_name, sender_city, sender_postal_code, sender_country").eq("id", merchant.id).maybeSingle();
  const senderConfigured = !!(merchantData?.sender_street && merchantData?.sender_city);

  const items = (order.order_items ?? []) as Array<{
    qty: number;
    unit_price: number;
    snapshot: Record<string, unknown>;
  }>;
  const ship = order.shipping_address as Record<string, unknown> | null;
  const status = order.status as "pending" | "paid" | "fulfilled" | "cancelled";
  const discount = (order as { discount_amount_kr?: number }).discount_amount_kr ?? 0;

  return (
    <div className="space-y-6">
      <Link
        href="/business/orders"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        Alla ordrar
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Order #{order.id.slice(0, 8)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{formatDateTime(order.created_at)}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Badge variant={orderStatusBadgeVariant(status)}>{orderPipelineLabel(status)}</Badge>
          <span className="font-display text-xl font-semibold">{formatPrice(order.total, order.currency)}</span>
        </div>
      </header>

      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">Kund</p>
              <p className="mt-1 text-sm font-medium">{order.customer_email ?? "Gäst"}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">Ekonomi</p>
              <ul className="mt-1 space-y-1 text-sm text-muted-foreground">
                <li>Delsumma: {formatPrice(order.subtotal, order.currency)}</li>
                {discount > 0 ? <li>Rabatt: −{formatPrice(discount, order.currency)}</li> : null}
                <li>Frakt: {formatPrice(order.shipping, order.currency)}</li>
                <li className="font-medium text-foreground">
                  Totalt: {formatPrice(order.total, order.currency)} · Du får{" "}
                  {formatPrice(order.total - order.fee, order.currency)} efter avgift
                </li>
              </ul>
            </div>
          </div>

          {(order as { packed_at?: string | null }).packed_at ? (
            <p className="text-xs text-muted-foreground">
              Packad: {formatDateTime((order as { packed_at: string }).packed_at)}
            </p>
          ) : null}
          {(order as { shipped_at?: string | null }).shipped_at ? (
            <p className="text-xs text-muted-foreground">
              Skickad: {formatDateTime((order as { shipped_at: string }).shipped_at)}
            </p>
          ) : null}
          {order.fulfilled_at ? (
            <p className="text-xs text-muted-foreground">Avslutad: {formatDateTime(order.fulfilled_at)}</p>
          ) : null}

          <div>
            <p className="text-xs font-semibold uppercase text-muted-foreground">Rader</p>
            <ul className="mt-2 space-y-1 text-sm">
              {items.map((it, idx) => {
                const snap = it.snapshot as { title?: string; size?: string; color?: string };
                return (
                  <li key={idx} className="flex justify-between gap-3">
                    <span>
                      {it.qty} × {snap.title ?? "—"}
                      {snap.size || snap.color ? (
                        <span className="text-muted-foreground">
                          {" "}
                          ({[snap.color, snap.size].filter(Boolean).join(" / ")})
                        </span>
                      ) : null}
                    </span>
                    <span className="font-medium">{formatPrice(it.unit_price * it.qty, order.currency)}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          {ship ? (
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">Leveransadress</p>
              <p className="mt-2 text-sm">
                {String(ship.name ?? "")}
                <br />
                {String(ship.line1 ?? "")}
                {ship.line2 ? `, ${ship.line2}` : ""}
                <br />
                {String(ship.postal_code ?? "")} {String(ship.city ?? "")}
                <br />
                {String(ship.country ?? "")}
              </p>
            </div>
          ) : null}

          {status === "paid" ? (
            <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
              {!(order as { packed_at?: string | null }).packed_at ? <PackButton orderId={order.id} /> : null}
              <FulfillButton orderId={order.id} />
            </div>
          ) : null}
        </CardContent>
      </Card>

      {(status === "paid" || labelId) ? (
        <ShippingLabelPanel
          orderId={order.id}
          defaultWeightGrams={
            items[0]
              ? ((items[0].snapshot as Record<string, unknown>).weight_grams as number | undefined)
              : undefined
          }
          defaultLengthCm={
            items[0]
              ? ((items[0].snapshot as Record<string, unknown>).package_length_cm as number | undefined)
              : undefined
          }
          defaultWidthCm={
            items[0]
              ? ((items[0].snapshot as Record<string, unknown>).package_width_cm as number | undefined)
              : undefined
          }
          defaultHeightCm={
            items[0]
              ? ((items[0].snapshot as Record<string, unknown>).package_height_cm as number | undefined)
              : undefined
          }
          senderConfigured={senderConfigured}
          existingLabel={
            shippingLabel
              ? {
                  trackingNumber: shippingLabel.tracking_number ?? "",
                  carrier: shippingLabel.carrier,
                  labelId: shippingLabel.id,
                  demoMode: shippingLabel.demo_mode,
                }
              : null
          }
        />
      ) : null}
    </div>
  );
}
