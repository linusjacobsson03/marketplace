import type { OrderStatus } from "@/lib/supabase/types";

export function orderPipelineLabel(status: OrderStatus): string {
  switch (status) {
    case "pending":
      return "Väntar betalning";
    case "paid":
      return "Packas / skickas";
    case "fulfilled":
      return "Skickad & klar";
    case "cancelled":
      return "Avbruten";
    default:
      return status;
  }
}

export function orderStatusBadgeVariant(
  status: OrderStatus,
): "default" | "success" | "destructive" | "muted" {
  if (status === "fulfilled") return "success";
  if (status === "paid") return "default";
  if (status === "cancelled") return "destructive";
  return "muted";
}
