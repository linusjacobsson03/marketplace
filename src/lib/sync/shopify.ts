import { createAdminClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";
import { normalizeShopifyProduct, type ShopifyProduct } from "./normalize";

const API_VERSION = "2024-01";

function shopifyFetch(shopUrl: string, token: string, path: string, options?: RequestInit) {
  const base = shopUrl.includes("://") ? shopUrl : `https://${shopUrl}`;
  return fetch(`${base}/admin/api/${API_VERSION}${path}`, {
    ...options,
    headers: {
      "X-Shopify-Access-Token": token,
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
  });
}

export async function fetchShopifyProducts(shopUrl: string, token: string): Promise<ShopifyProduct[]> {
  const products: ShopifyProduct[] = [];
  let url: string | null = `/products.json?limit=250&fields=id,title,body_html,vendor,product_type,tags,handle,images,options,variants`;

  while (url) {
    const res = await shopifyFetch(shopUrl, token, url);
    if (!res.ok) throw new Error(`Shopify API ${res.status}: ${await res.text()}`);
    const data = await res.json();
    products.push(...(data.products ?? []));

    // Shopify pagination via Link header: <url>; rel="next"
    const link = res.headers.get("Link") ?? "";
    const nextMatch = link.match(/<([^>]+)>;\s*rel="next"/);
    if (nextMatch) {
      const nextFull = new URL(nextMatch[1]);
      url = nextFull.pathname + nextFull.search;
    } else {
      url = null;
    }
  }
  return products;
}

export async function fetchShopifyLocations(shopUrl: string, token: string): Promise<string[]> {
  const res = await shopifyFetch(shopUrl, token, "/locations.json");
  if (!res.ok) return [];
  const data = await res.json();
  return (data.locations ?? []).map((l: { id: number }) => String(l.id));
}

export async function registerShopifyWebhooks(shopUrl: string, token: string): Promise<void> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const topics = ["products/update", "products/delete", "inventory_levels/update"];
  for (const topic of topics) {
    await shopifyFetch(shopUrl, token, "/webhooks.json", {
      method: "POST",
      body: JSON.stringify({
        webhook: { topic, address: `${appUrl}/api/webhooks/shopify`, format: "json" },
      }),
    });
  }
}

export type SyncResult = { created: number; updated: number; errors: string[] };

export async function syncShopifyProducts(integrationId: string): Promise<SyncResult> {
  const admin = createAdminClient();

  const { data: integration } = await admin
    .from("merchant_integrations")
    .select("id, merchant_id, shop_url, access_token")
    .eq("id", integrationId)
    .single();

  if (!integration?.access_token) return { created: 0, updated: 0, errors: ["Integration not found"] };

  await admin.from("merchant_integrations").update({ status: "syncing" }).eq("id", integrationId);

  let created = 0;
  const updated = 0;
  const errors: string[] = [];

  try {
    const shopifyProducts = await fetchShopifyProducts(integration.shop_url, integration.access_token);

    for (const sp of shopifyProducts) {
      try {
        const normalized = normalizeShopifyProduct(sp);
        await upsertProduct(admin, normalized, integration.merchant_id, integrationId);
        created++;
      } catch (e) {
        errors.push(`"${sp.title}": ${e instanceof Error ? e.message : "fel"}`);
      }
    }

    await admin.from("merchant_integrations").update({
      status: "connected",
      last_synced_at: new Date().toISOString(),
      product_count: created,
      error_message: null,
    }).eq("id", integrationId);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Sync misslyckades";
    await admin.from("merchant_integrations").update({ status: "error", error_message: msg }).eq("id", integrationId);
    errors.push(msg);
  }

  return { created, updated, errors };
}

async function upsertProduct(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  admin: any,
  normalized: ReturnType<typeof normalizeShopifyProduct>,
  merchantId: string,
  integrationId: string,
) {
  // Resolve or create brand
  let brand_id: string | null = null;
  if (normalized.brand_name) {
    const brandSlug = slugify(normalized.brand_name);
    const { data: existing } = await admin.from("brands").select("id").eq("slug", brandSlug).maybeSingle();
    if (existing) {
      brand_id = existing.id;
    } else {
      const { data: nb } = await admin.from("brands").insert({ name: normalized.brand_name, slug: brandSlug }).select("id").maybeSingle();
      brand_id = nb?.id ?? null;
    }
  }

  // Check if product with this platform_product_id already exists
  const { data: existingProduct } = await admin
    .from("products")
    .select("id, slug")
    .eq("platform_product_id", normalized.platform_product_id)
    .eq("merchant_id", merchantId)
    .maybeSingle();

  let productId: string;

  if (existingProduct) {
    // Update existing product
    await admin.from("products").update({
      title: normalized.title,
      description: normalized.description,
      base_price: normalized.base_price,
      compare_at_price: normalized.compare_at_price,
      brand_id,
      tags: normalized.tags,
      product_type: normalized.product_type,
      weight_grams: normalized.weight_grams,
    }).eq("id", existingProduct.id);
    productId = existingProduct.id;
    // Update variants
    await admin.from("product_variants").delete().eq("product_id", productId);
    await admin.from("product_images").delete().eq("product_id", productId);
  } else {
    // Deduplicate slug
    let slug = normalized.slug;
    const { data: slugConflict } = await admin.from("products").select("id").eq("slug", slug).maybeSingle();
    if (slugConflict) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

    const { data: created, error } = await admin.from("products").insert({
      merchant_id: merchantId,
      integration_id: integrationId,
      platform_product_id: normalized.platform_product_id,
      title: normalized.title,
      description: normalized.description,
      slug,
      base_price: normalized.base_price,
      compare_at_price: normalized.compare_at_price,
      brand_id,
      tags: normalized.tags,
      product_type: normalized.product_type,
      weight_grams: normalized.weight_grams,
      status: "draft",
      review_note: null,
    }).select("id").single();

    if (error || !created) throw new Error(error?.message ?? "Could not create product");
    productId = created.id;
  }

  if (normalized.variants.length > 0) {
    await admin.from("product_variants").insert(
      normalized.variants.map((v) => ({
        product_id: productId,
        sku: v.sku,
        size: v.size,
        color: v.color,
        price: v.price,
        stock_qty: v.stock_qty,
        barcode: v.barcode,
        platform_variant_id: v.platform_variant_id,
        platform_inventory_item_id: v.platform_inventory_item_id,
      })),
    );
  }

  if (normalized.imageUrls.length > 0) {
    await admin.from("product_images").insert(
      normalized.imageUrls.map((url, i) => ({ product_id: productId, url, sort_order: i })),
    );
  }
}

export async function deductShopifyInventory(
  shopUrl: string,
  token: string,
  items: Array<{ platform_inventory_item_id: string | null; qty: number }>,
): Promise<void> {
  const locationIds = await fetchShopifyLocations(shopUrl, token);
  const locationId = locationIds[0];
  if (!locationId) return;

  for (const item of items) {
    if (!item.platform_inventory_item_id) continue;
    await shopifyFetch(shopUrl, token, "/inventory_levels/adjust.json", {
      method: "POST",
      body: JSON.stringify({
        location_id: locationId,
        inventory_item_id: item.platform_inventory_item_id,
        available_adjustment: -item.qty,
      }),
    });
  }
}

export async function syncSingleShopifyProduct(
  integrationId: string,
  shopifyProductId: string,
): Promise<void> {
  const admin = createAdminClient();
  const { data: integration } = await admin
    .from("merchant_integrations")
    .select("merchant_id, shop_url, access_token")
    .eq("id", integrationId)
    .single();
  if (!integration?.access_token) return;

  const res = await shopifyFetch(integration.shop_url, integration.access_token, `/products/${shopifyProductId}.json`);
  if (!res.ok) return;
  const data = await res.json();
  const sp: ShopifyProduct = data.product;
  if (!sp) return;

  const normalized = normalizeShopifyProduct(sp);
  await upsertProduct(admin, normalized, integration.merchant_id, integrationId);
}
