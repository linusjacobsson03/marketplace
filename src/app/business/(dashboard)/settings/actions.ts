"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";

function emptyToNull(v: unknown): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
}

const emailOrNull = z.preprocess(
  (v) => (typeof v !== "string" || v.trim() === "" ? null : v.trim()),
  z.union([z.string().email(), z.null()]),
);

const urlOrNull = z.preprocess(
  (v) => (typeof v !== "string" || v.trim() === "" ? null : v.trim()),
  z.union([z.string().url(), z.null()]),
);

const settingsSchema = z.object({
  store_name: z.string().min(2),
  description: z.string().min(10).max(800),
  banner_url: z.string().url().optional().nullable(),
  logo_url: z.string().url().optional().nullable(),
  wholesale_enabled: z.boolean().default(false),
  wholesale_min_order: z.coerce.number().int().min(0).default(0),
  wholesale_notes: z.string().max(800).optional().nullable(),
  hero_title: z.string().max(120).nullish(),
  hero_subtitle: z.string().max(240).nullish(),
  about: z.string().max(8000).nullish(),
  contact_email: emailOrNull,
  contact_phone: z.string().max(40).nullish(),
  contact_address: z.string().max(500).nullish(),
  social_instagram: z.string().max(200).nullish(),
  social_facebook: z.string().max(200).nullish(),
  social_tiktok: z.string().max(200).nullish(),
  social_website: z.string().max(500).nullish(),
  accent_color: z
    .string()
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Ogiltig färg (hex)")
    .nullish(),
  seo_title: z.string().max(70).nullish(),
  seo_description: z.string().max(320).nullish(),
  og_image_url: urlOrNull,
  sender_name: z.string().max(200).nullish(),
  sender_street: z.string().max(300).nullish(),
  sender_postal_code: z.string().max(20).nullish(),
  sender_city: z.string().max(100).nullish(),
  sender_country: z.string().max(2).nullish(),
});

export type SettingsState = { ok?: boolean; error?: string };

export async function updateMerchantSettings(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const merchant = await getMerchantForUser();
  if (!merchant) return { error: "Inte inloggad" };

  const parsed = settingsSchema.safeParse({
    store_name: formData.get("store_name"),
    description: formData.get("description"),
    banner_url: (formData.get("banner_url") as string) || null,
    logo_url: (formData.get("logo_url") as string) || null,
    wholesale_enabled: formData.get("wholesale_enabled") === "on",
    wholesale_min_order: formData.get("wholesale_min_order") || 0,
    wholesale_notes: (formData.get("wholesale_notes") as string) || null,
    hero_title: emptyToNull(formData.get("hero_title")),
    hero_subtitle: emptyToNull(formData.get("hero_subtitle")),
    about: emptyToNull(formData.get("about")),
    contact_email: formData.get("contact_email"),
    contact_phone: emptyToNull(formData.get("contact_phone")),
    contact_address: emptyToNull(formData.get("contact_address")),
    social_instagram: emptyToNull(formData.get("social_instagram")),
    social_facebook: emptyToNull(formData.get("social_facebook")),
    social_tiktok: emptyToNull(formData.get("social_tiktok")),
    social_website: emptyToNull(formData.get("social_website")),
    accent_color: emptyToNull(formData.get("accent_color")) ?? "#0F172A",
    seo_title: emptyToNull(formData.get("seo_title")),
    seo_description: emptyToNull(formData.get("seo_description")),
    og_image_url: formData.get("og_image_url"),
    sender_name: emptyToNull(formData.get("sender_name")),
    sender_street: emptyToNull(formData.get("sender_street")),
    sender_postal_code: emptyToNull(formData.get("sender_postal_code")),
    sender_city: emptyToNull(formData.get("sender_city")),
    sender_country: emptyToNull(formData.get("sender_country")) ?? "SE",
  });
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const data = {
    ...parsed.data,
    accent_color: parsed.data.accent_color ?? "#0F172A",
  };

  const supabase = await createClient();
  const { error } = await supabase.from("merchants").update(data).eq("id", merchant.id);
  if (error) return { error: error.message };
  revalidatePath("/business/settings");
  revalidatePath(`/store/${merchant.slug}`);
  return { ok: true };
}
