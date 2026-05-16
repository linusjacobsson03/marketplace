"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { getProfile, getUser } from "@/lib/auth";

const ADMIN_EMAIL = "linusjacobsson33@gmail.com";

async function requireAdmin() {
  const [profile, user] = await Promise.all([getProfile(), getUser()]);
  if (!profile || profile.role !== "admin") return null;
  if (!user || user.email !== ADMIN_EMAIL) return null;
  return createAdminClient();
}

export async function approveMerchant(merchantId: string) {
  const admin = await requireAdmin();
  if (!admin) return;
  await admin
    .from("merchants")
    .update({
      approved: true,
      ever_approved: true,
      application_rejected_at: null,
      application_review_note: null,
    })
    .eq("id", merchantId);
  revalidatePath("/admin/merchants");
  revalidatePath("/", "layout");
}

export async function rejectMerchantApplication(merchantId: string, note: string) {
  const admin = await requireAdmin();
  if (!admin) return;
  const trimmed = note.trim();
  await admin
    .from("merchants")
    .update({
      approved: false,
      application_rejected_at: new Date().toISOString(),
      application_review_note: trimmed || null,
    })
    .eq("id", merchantId);
  revalidatePath("/admin/merchants");
  revalidatePath("/", "layout");
}

/** Avpublicera en tidigare godkänd butik (påverkar inte ever_approved). */
export async function unpublishMerchant(merchantId: string) {
  const admin = await requireAdmin();
  if (!admin) return;
  await admin.from("merchants").update({ approved: false }).eq("id", merchantId);
  revalidatePath("/admin/merchants");
  revalidatePath("/", "layout");
}

/** @deprecated Använd approveMerchant / unpublishMerchant / rejectMerchantApplication */
export async function setMerchantApproval(merchantId: string, approved: boolean) {
  if (approved) await approveMerchant(merchantId);
  else await unpublishMerchant(merchantId);
}
