"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";

export async function setWholesaleStatus(profileId: string, status: "approved" | "rejected" | "pending") {
  const me = await getProfile();
  if (me?.role !== "admin") return { error: "Inte behörig" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ wholesale_status: status })
    .eq("id", profileId);
  if (error) return { error: error.message };
  revalidatePath("/admin/foretag");
  return { ok: true };
}
