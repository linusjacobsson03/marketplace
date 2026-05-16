"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";

const resubmitSchema = z.object({
  sellerApplication: z
    .string()
    .min(150, "Skriv minst 150 tecken")
    .max(8000, "Max 8000 tecken"),
});

export type ResubmitApplicationState = { error?: string; ok?: boolean };

export async function resubmitSellerApplication(
  _prev: ResubmitApplicationState,
  formData: FormData,
): Promise<ResubmitApplicationState> {
  const merchant = await getMerchantForUser();
  if (!merchant) return { error: "Ingen butik" };
  if (merchant.approved) return { error: "Butiken är redan godkänd" };
  if (!merchant.application_rejected_at) return { error: "Det finns ingen avslagen ansökan att uppdatera" };

  const parsed = resubmitSchema.safeParse({
    sellerApplication: formData.get("sellerApplication"),
  });
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("merchants")
    .update({
      seller_application: parsed.data.sellerApplication.trim(),
      application_rejected_at: null,
      application_review_note: null,
    })
    .eq("id", merchant.id);

  if (error) return { error: error.message };

  revalidatePath("/business/dashboard");
  revalidatePath("/admin/merchants");
  return { ok: true };
}
