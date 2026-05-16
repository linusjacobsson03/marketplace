"use server";

import { createAdminClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";
import { verifyWooCredentials, encodeWooCreds, syncWooProducts } from "@/lib/sync/woocommerce";
import { syncShopifyProducts } from "@/lib/sync/shopify";

export type ActionResult = { error?: string; success?: boolean };

export async function connectShopifyManualAction(formData: FormData): Promise<ActionResult> {
  const merchant = await getMerchantForUser();
  if (!merchant) return { error: "Inte inloggad" };

  let shopUrl = (formData.get("shop_url") as string ?? "").trim().toLowerCase();
  const token = (formData.get("access_token") as string ?? "").trim();

  if (!shopUrl || !token) return { error: "Fyll i alla fält" };

  // Normalize: strip protocol and trailing slash, append .myshopify.com if missing
  shopUrl = shopUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  if (!shopUrl.includes(".")) shopUrl = `${shopUrl}.myshopify.com`;

  if (!/^[a-zA-Z0-9-]+\.myshopify\.com$/.test(shopUrl)) {
    return { error: "Ange en giltig Shopify-butiksadress, t.ex. minbutik.myshopify.com" };
  }

  // Verify token by fetching shop info
  let verifyOk = false;
  try {
    const res = await fetch(`https://${shopUrl}/admin/api/2024-01/shop.json`, {
      headers: { "X-Shopify-Access-Token": token, "Content-Type": "application/json" },
    });
    verifyOk = res.ok;
  } catch {
    verifyOk = false;
  }
  if (!verifyOk) {
    return { error: "Kunde inte verifiera — kontrollera butiksadress och access token." };
  }

  const admin = createAdminClient();
  const { data: integration, error: upsertErr } = await admin
    .from("merchant_integrations")
    .upsert({
      merchant_id: merchant.id,
      platform: "shopify",
      shop_url: shopUrl,
      access_token: token,
      status: "connected",
    }, { onConflict: "merchant_id,platform" })
    .select("id")
    .single();

  if (upsertErr || !integration) return { error: "Databasfel — försök igen" };

  syncShopifyProducts(integration.id).catch(() => {});

  return { success: true };
}

export async function connectWooCommerceAction(formData: FormData): Promise<ActionResult> {
  const merchant = await getMerchantForUser();
  if (!merchant) return { error: "Inte inloggad" };

  const siteUrl = (formData.get("site_url") as string ?? "").trim().replace(/\/$/, "");
  const key = (formData.get("consumer_key") as string ?? "").trim();
  const secret = (formData.get("consumer_secret") as string ?? "").trim();

  if (!siteUrl || !key || !secret) return { error: "Fyll i alla fält" };
  if (!/^https?:\/\//i.test(siteUrl)) return { error: "Butiksadress måste börja med https://" };

  const encodedCreds = encodeWooCreds(key, secret);
  const valid = await verifyWooCredentials(siteUrl, encodedCreds);
  if (!valid) return { error: "Kunde inte verifiera WooCommerce-uppgifterna. Kontrollera URL och API-nycklar." };

  const admin = createAdminClient();
  const { data: integration, error: upsertErr } = await admin
    .from("merchant_integrations")
    .upsert({
      merchant_id: merchant.id,
      platform: "woocommerce",
      shop_url: siteUrl,
      access_token: encodedCreds,
      status: "connected",
    }, { onConflict: "merchant_id,platform" })
    .select("id")
    .single();

  if (upsertErr || !integration) return { error: "Databasfel — försök igen" };

  syncWooProducts(integration.id).catch(() => {});

  return { success: true };
}

export async function syncNowAction(integrationId: string): Promise<ActionResult> {
  const merchant = await getMerchantForUser();
  if (!merchant) return { error: "Inte inloggad" };

  const admin = createAdminClient();
  const { data: integration } = await admin
    .from("merchant_integrations")
    .select("id, platform, merchant_id")
    .eq("id", integrationId)
    .eq("merchant_id", merchant.id)
    .maybeSingle();

  if (!integration) return { error: "Integration hittades inte" };

  if (integration.platform === "shopify") {
    syncShopifyProducts(integrationId).catch(() => {});
  } else if (integration.platform === "woocommerce") {
    syncWooProducts(integrationId).catch(() => {});
  }

  return { success: true };
}

export async function disconnectIntegrationAction(integrationId: string): Promise<ActionResult> {
  const merchant = await getMerchantForUser();
  if (!merchant) return { error: "Inte inloggad" };

  const admin = createAdminClient();
  const { error } = await admin
    .from("merchant_integrations")
    .delete()
    .eq("id", integrationId)
    .eq("merchant_id", merchant.id);

  if (error) return { error: "Kunde inte koppla bort" };
  return { success: true };
}
