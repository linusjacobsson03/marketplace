"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";

const codeSchema = z.object({
  code: z.string().min(2).max(40),
  percent_off: z.coerce.number().int().min(1).max(100),
  min_subtotal_kr: z.coerce.number().int().min(0).default(0),
  expires_at: z.string().optional().nullable(),
  max_redemptions: z.coerce.number().int().min(1).optional().nullable(),
});

export type DiscountCrudState = { error?: string; ok?: string };

export async function createDiscountCodeAction(_prev: DiscountCrudState, formData: FormData): Promise<DiscountCrudState> {
  const merchant = await getMerchantForUser();
  if (!merchant) return { error: "Inte inloggad" };
  const parsed = codeSchema.safeParse({
    code: formData.get("code"),
    percent_off: formData.get("percent_off"),
    min_subtotal_kr: formData.get("min_subtotal_kr"),
    expires_at: formData.get("expires_at") || null,
    max_redemptions: formData.get("max_redemptions") || null,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Ogiltig data" };

  const supabase = await createClient();
  const expires =
    parsed.data.expires_at && parsed.data.expires_at.trim().length > 0
      ? new Date(parsed.data.expires_at).toISOString()
      : null;
  const { error } = await supabase.from("merchant_discount_codes").insert({
    merchant_id: merchant.id,
    code: parsed.data.code.trim().toLowerCase(),
    percent_off: parsed.data.percent_off,
    min_subtotal_kr: parsed.data.min_subtotal_kr,
    active: true,
    expires_at: expires,
    max_redemptions: parsed.data.max_redemptions ?? null,
  });
  if (error) return { error: error.message };
  revalidatePath("/business/discounts");
  return { ok: "Kod skapad" };
}

export async function discountRowAction(formData: FormData) {
  const op = String(formData.get("op"));
  const id = String(formData.get("id"));
  if (!id) return;
  const merchant = await getMerchantForUser();
  if (!merchant) return;
  const supabase = await createClient();
  if (op === "toggle") {
    const next = formData.get("next") === "1";
    await supabase.from("merchant_discount_codes").update({ active: next }).eq("id", id).eq("merchant_id", merchant.id);
  }
  if (op === "delete") {
    await supabase.from("merchant_discount_codes").delete().eq("id", id).eq("merchant_id", merchant.id);
  }
  revalidatePath("/business/discounts");
}
