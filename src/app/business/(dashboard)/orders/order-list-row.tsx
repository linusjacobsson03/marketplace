import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { OrderStatus } from "@/lib/supabase/types";
import { orderPipelineLabel, orderStatusBadgeVariant } from "@/lib/merchant-order-copy";
import { formatDateTime, formatPrice } from "@/lib/utils";

type OrderRow = {
  id: string;
  status: OrderStatus;
  total: number;
  currency: string;
  customer_email: string | null;
  created_at: string;
  packed_at: string | null;
  shipped_at: string | null;
};

export function MerchantOrderListRow({ order }: { order: OrderRow }) {
  const packed = !!order.packed_at;
  const shipped = !!order.shipped_at;
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs uppercase text-muted-foreground">#{order.id.slice(0, 8)}</p>
          <p className="truncate text-sm font-medium">{order.customer_email ?? "Gäst"}</p>
          <p className="text-xs text-muted-foreground">{formatDateTime(order.created_at)}</p>
          {order.status === "paid" ? (
            <p className="mt-1 text-xs text-muted-foreground">
              {packed ? "Packad" : "Ej packad"}
              {shipped ? " · Skickad" : ""}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={orderStatusBadgeVariant(order.status)}>{orderPipelineLabel(order.status)}</Badge>
          <span className="font-display text-lg font-semibold">{formatPrice(order.total, order.currency)}</span>
          <Button asChild size="sm" variant="outline">
            <Link href={`/business/orders/${order.id}`}>Hantera</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
