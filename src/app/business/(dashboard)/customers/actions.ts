"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";
import { customerDetailPath } from "@/lib/merchant-customer-id";

const noteSchema = z
  .object({
    notes: z.string().optional(),
    tags: z.string().optional(),
    customer_user_id: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? null : v),
      z.string().uuid().nullable(),
    ),
    customer_email: z.preprocess(
      (v) => (typeof v === "string" && v.trim() === "" ? null : v),
      z.string().email().nullable(),
    ),
  })
  .refine((d) => d.customer_user_id != null || d.customer_email != null, {
    message: "Saknar kundidentifierare",
  });

function parseTags(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export type SaveCustomerNoteState = { error?: string; ok?: boolean };

export async function saveMerchantCustomerNote(
  _prev: SaveCustomerNoteState,
  formData: FormData,
): Promise<SaveCustomerNoteState> {
  const merchant = await getMerchantForUser();
  if (!merchant) return { error: "Inte inloggad som handlare" };

  const parsed = noteSchema.safeParse({
    notes: formData.get("notes") ?? "",
    tags: formData.get("tags") ?? "",
    customer_user_id: (formData.get("customer_user_id") as string) || null,
    customer_email: (formData.get("customer_email") as string) || null,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Ogiltig data" };

  const { notes, tags, customer_user_id, customer_email } = parsed.data;

  const supabase = await createClient();
  const tagArr = parseTags(tags);
  const notesVal = notes?.trim() || null;

  let q = supabase.from("merchant_customer_notes").select("id").eq("merchant_id", merchant.id);
  if (customer_user_id) q = q.eq("customer_user_id", customer_user_id);
  else q = q.is("customer_user_id", null).eq("customer_email", customer_email!);

  const { data: existing } = await q.maybeSingle();

  if (existing?.id) {
    const { error } = await supabase
      .from("merchant_customer_notes")
      .update({ notes: notesVal, tags: tagArr })
      .eq("id", existing.id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from("merchant_customer_notes").insert({
      merchant_id: merchant.id,
      customer_user_id: customer_user_id ?? null,
      customer_email: customer_user_id ? null : customer_email!.trim().toLowerCase(),
      notes: notesVal,
      tags: tagArr,
    });
    if (error) return { error: error.message };
  }

  const path = customerDetailPath(customer_user_id ?? undefined, customer_email ?? undefined);
  revalidatePath("/business/customers");
  revalidatePath(path);
  return { ok: true };
}
