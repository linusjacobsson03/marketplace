"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";

function revalidateOrderPaths(orderId: string) {
  revalidatePath("/business/orders");
  revalidatePath(`/business/orders/${orderId}`);
  revalidatePath("/business/dashboard");
}

export async function markPackedAction(orderId: string) {
  const merchant = await getMerchantForUser();
  if (!merchant) return;
  const supabase = await createClient();
  const now = new Date().toISOString();
  await supabase
    .from("orders")
    .update({ packed_at: now })
    .eq("id", orderId)
    .eq("merchant_id", merchant.id)
    .eq("status", "paid")
    .is("packed_at", null);
  revalidateOrderPaths(orderId);
}

export async function markFulfilledAction(orderId: string) {
  const merchant = await getMerchantForUser();
  if (!merchant) return;
  const supabase = await createClient();
  const now = new Date().toISOString();
  await supabase
    .from("orders")
    .update({
      status: "fulfilled",
      fulfilled_at: now,
      shipped_at: now,
    })
    .eq("id", orderId)
    .eq("merchant_id", merchant.id)
    .eq("status", "paid");
  revalidateOrderPaths(orderId);
}
