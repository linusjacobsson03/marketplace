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

export async function approveProduct(productId: string) {
  const admin = await requireAdmin();
  if (!admin) return;
  await admin
    .from("products")
    .update({ status: "active", review_note: null })
    .eq("id", productId);
  revalidatePath("/admin/produkter");
  revalidatePath("/", "layout");
}

export async function rejectProduct(productId: string, note: string) {
  const admin = await requireAdmin();
  if (!admin) return;
  const trimmed = note.trim();
  await admin
    .from("products")
    .update({ status: "draft", review_note: trimmed || null })
    .eq("id", productId);
  revalidatePath("/admin/produkter");
  revalidatePath("/business/products");
}
