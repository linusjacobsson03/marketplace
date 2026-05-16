"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import { slugify } from "@/lib/utils";

async function requireAdmin() {
  const p = await getProfile();
  if (!p || p.role !== "admin") throw new Error("Inte tillåtet");
}

export type Result = { error?: string; ok?: boolean };

export async function createCategoryAction(_prev: Result, formData: FormData): Promise<Result> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const parent_id = (formData.get("parent_id") as string) || null;
  const image_url = (formData.get("image_url") as string) || null;
  const sort_order = Number(formData.get("sort_order") ?? 0);
  if (name.length < 2) return { error: "Namn för kort" };
  const slug = slugify(name);
  const admin = createAdminClient();
  const { error } = await admin.from("categories").insert({ name, slug, parent_id, image_url, sort_order });
  if (error) return { error: error.message };
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteCategoryAction(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  await admin.from("categories").delete().eq("id", id);
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
}

export async function createBrandAction(_prev: Result, formData: FormData): Promise<Result> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) return { error: "Namn för kort" };
  const slug = slugify(name);
  const description = (formData.get("description") as string) || null;
  const logo_url = (formData.get("logo_url") as string) || null;
  const admin = createAdminClient();
  const { error } = await admin.from("brands").insert({ name, slug, description, logo_url });
  if (error) return { error: error.message };
  revalidatePath("/admin/brands");
  return { ok: true };
}

export async function deleteBrandAction(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  await admin.from("brands").delete().eq("id", id);
  revalidatePath("/admin/brands");
}

export async function addCrossLinkAction(sourceId: string, targetId: string): Promise<Result> {
  await requireAdmin();
  if (!sourceId || !targetId || sourceId === targetId) return { error: "Välj två olika kategorier" };
  const admin = createAdminClient();
  const { error } = await admin
    .from("category_cross_links")
    .insert({ source_id: sourceId, target_id: targetId });
  if (error) return { error: error.message };
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeCrossLinkAction(sourceId: string, targetId: string): Promise<void> {
  await requireAdmin();
  const admin = createAdminClient();
  await admin
    .from("category_cross_links")
    .delete()
    .eq("source_id", sourceId)
    .eq("target_id", targetId);
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
}
