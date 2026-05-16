import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile, UserRole } from "@/lib/supabase/types";

export async function getUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function getProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return (data as Profile | null) ?? null;
}

export async function getMerchantForUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("merchants").select("*").eq("owner_id", user.id).maybeSingle();
  return data;
}

export async function requireRole(role: UserRole | UserRole[]) {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const allowed = Array.isArray(role) ? role : [role];
  if (!allowed.includes(profile.role) && profile.role !== "admin") {
    redirect("/");
  }
  return profile;
}

/** @deprecated B2B-köparkonton används inte längre; anrop omdirigerar till startsidan. */
export async function requireWholesaleAccount() {
  redirect("/");
}

/** True om B2B-användare är godkänd och därmed ska se wholesale-priser. */
export function isWholesaleApproved(profile: Profile | null | undefined): boolean {
  return !!profile && profile.account_type === "wholesale" && profile.wholesale_status === "approved";
}
