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

export async function blockUserAction(userId: string, reason: string) {
  const admin = await requireAdmin();
  if (!admin) return { error: "Inte tillåtet" };
  await admin
    .from("profiles")
    .update({ blocked: true, blocked_at: new Date().toISOString(), blocked_reason: reason.trim() || null })
    .eq("id", userId);
  revalidatePath("/admin/users");
}

export async function unblockUserAction(userId: string) {
  const admin = await requireAdmin();
  if (!admin) return { error: "Inte tillåtet" };
  await admin
    .from("profiles")
    .update({ blocked: false, blocked_at: null, blocked_reason: null })
    .eq("id", userId);
  revalidatePath("/admin/users");
}
