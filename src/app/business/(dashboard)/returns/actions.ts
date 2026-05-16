"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";
import type { MerchantReturnStatus } from "@/lib/supabase/types";

const createSchema = z.object({
  order_id: z.string().uuid(),
  reason: z.string().max(2000).optional().nullable(),
});

export async function createReturnRequestAction(formData: FormData) {
  const merchant = await getMerchantForUser();
  if (!merchant) redirect("/business/returns/new?error=" + encodeURIComponent("Inte inloggad"));
  const parsed = createSchema.safeParse({
    order_id: formData.get("order_id"),
    reason: formData.get("reason") || null,
  });
  if (!parsed.success) {
    redirect("/business/returns/new?error=" + encodeURIComponent(parsed.error.issues[0]?.message ?? "Ogiltig data"));
  }

  const supabase = await createClient();
  const { data: order } = await supabase
    .from("orders")
    .select("id, merchant_id, status")
    .eq("id", parsed.data.order_id)
    .maybeSingle();

  if (!order || order.merchant_id !== merchant.id) {
    redirect("/business/returns/new?error=" + encodeURIComponent("Order hittades inte"));
  }
  if (!["paid", "fulfilled"].includes(order.status as string)) {
    redirect("/business/returns/new?error=" + encodeURIComponent("Endast betalda eller genomförda ordrar"));
  }

  const { error } = await supabase.from("merchant_return_requests").insert({
    merchant_id: merchant.id,
    order_id: parsed.data.order_id,
    reason: parsed.data.reason?.trim() || null,
    status: "open",
  });
  if (error) redirect("/business/returns/new?error=" + encodeURIComponent(error.message));
  revalidatePath("/business/returns");
  revalidatePath("/business/dashboard");
  redirect("/business/returns");
}

export async function updateReturnStatusAction(formData: FormData) {
  const merchant = await getMerchantForUser();
  if (!merchant) return;
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as MerchantReturnStatus;
  const allowed: MerchantReturnStatus[] = ["open", "approved", "received", "closed", "rejected"];
  if (!id || !allowed.includes(status)) return;

  const supabase = await createClient();
  await supabase
    .from("merchant_return_requests")
    .update({ status })
    .eq("id", id)
    .eq("merchant_id", merchant.id);
  revalidatePath("/business/returns");
  revalidatePath(`/business/returns/${id}`);
  revalidatePath("/business/dashboard");
}

export async function updateReturnNoteAction(formData: FormData) {
  const merchant = await getMerchantForUser();
  if (!merchant) return;
  const id = String(formData.get("id"));
  const merchant_note = String(formData.get("merchant_note") ?? "").trim() || null;
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("merchant_return_requests").update({ merchant_note }).eq("id", id).eq("merchant_id", merchant.id);
  revalidatePath(`/business/returns/${id}`);
}
