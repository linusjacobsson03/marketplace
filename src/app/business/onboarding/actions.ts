"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/site-url";
import { stripe } from "@/lib/stripe";
import { slugify } from "@/lib/utils";

const merchantSchema = z.object({
  storeName: z.string().min(2, "Minst 2 tecken"),
  description: z.string().min(10, "Beskriv din butik kort").max(500, "Max 500 tecken"),
  sellerApplication: z
    .string()
    .min(150, "Skriv minst 150 tecken om ert företag och vad ni ska sälja (ansökan till Nordmark)")
    .max(8000, "Max 8000 tecken"),
  slug: z.string().min(2, "Slug är för kort").regex(/^[a-z0-9-]+$/, "Endast a-z, 0-9 och -"),
});

export type OnboardingState = { error?: string };

export async function saveMerchantInfo(_prev: OnboardingState, formData: FormData): Promise<OnboardingState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Du är inte inloggad" };

  const parsed = merchantSchema.safeParse({
    storeName: formData.get("storeName"),
    description: formData.get("description"),
    sellerApplication: formData.get("sellerApplication"),
    slug: slugify(String(formData.get("slug") ?? formData.get("storeName") ?? "")),
  });
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const { error } = await supabase.from("merchants").insert({
    owner_id: user.id,
    store_name: parsed.data.storeName,
    description: parsed.data.description,
    seller_application: parsed.data.sellerApplication.trim(),
    slug: parsed.data.slug,
  });
  if (error) {
    if (error.code === "23505") return { error: "Slug eller butik finns redan" };
    return { error: error.message };
  }

  await supabase.from("profiles").update({ role: "merchant" }).eq("id", user.id);
  revalidatePath("/business/onboarding");
  revalidatePath("/business/dashboard");
  redirect("/business/dashboard");
}

export async function startStripeConnect(): Promise<{ error?: string; url?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  const { data: merchant } = await supabase
    .from("merchants")
    .select("id, stripe_account_id, store_name")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!merchant) return { error: "Skapa butik först" };

  let accountId = merchant.stripe_account_id;
  if (!accountId) {
    try {
      const account = await stripe.accounts.create({
        type: "express",
        country: "SE",
        email: user.email,
        business_type: "company",
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
        metadata: { merchant_id: merchant.id, store_name: merchant.store_name },
      });
      accountId = account.id;
      await supabase.from("merchants").update({ stripe_account_id: accountId }).eq("id", merchant.id);
    } catch (err) {
      console.error("[stripe-connect] account.create error", err);
      return { error: "Kunde inte ansluta till Stripe" };
    }
  }

  const baseUrl = await getSiteUrl();
  try {
    const link = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: `${baseUrl}/business/payouts`,
      return_url: `${baseUrl}/business/payouts`,
      type: "account_onboarding",
    });
    return { url: link.url };
  } catch (err) {
    console.error("[stripe-connect] accountLinks.create error", err);
    return { error: "Kunde inte skapa onboarding-länk" };
  }
}
