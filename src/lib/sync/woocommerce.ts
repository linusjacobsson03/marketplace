import { createAdminClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";
import { normalizeWooProduct, type WooProduct, type WooVariation } from "./normalize";

function wooHeaders(encodedCreds: string) {
  return {
    Authorization: `Basic ${encodedCreds}`,
    "Content-Type": "application/json",
  };
}

export function encodeWooCreds(key: string, secret: string): string {
  return Buffer.from(`${key}:${secret}`).toString("base64");
}

async function wooGet(siteUrl: string, encodedCreds: string, path: string): Promise<Response> {
  const base = siteUrl.replace(/\/$/, "");
  return fetch(`${base}/wp-json/wc/v3${path}`, { headers: wooHeaders(encodedCreds) });
}

export async function verifyWooCredentials(siteUrl: string, encodedCreds: string): Promise<boolean> {
  try {
    const res = await wooGet(siteUrl, encodedCreds, "/");
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchWooProducts(siteUrl: string, encodedCreds: string): Promise<WooProduct[]> {
  const products: WooProduct[] = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const res = await wooGet(siteUrl, encodedCreds, `/products?per_page=100&page=${page}&status=publish`);
    if (!res.ok) throw new Error(`WooCommerce API ${res.status}: ${await res.text()}`);
    const data: WooProduct[] = await res.json();
    products.push(...data);
    totalPages = parseInt(res.headers.get("X-WP-TotalPages") ?? "1");
    page++;
  }
  return products;
}

async function fetchWooVariations(siteUrl: string, encodedCreds: string, productId: number): Promise<WooVariation[]> {
  const res = await wooGet(siteUrl, encodedCreds, `/products/${productId}/variations?per_page=100`);
  if (!res.ok) return [];
  return res.json();
}

export type SyncResult = { created: number; updated: number; errors: string[] };

export async function syncWooProducts(integrationId: string): Promise<SyncResult> {
  const admin = createAdminClient();

  const { data: integration } = await admin
    .from("merchant_integrations")
    .select("id, merchant_id, shop_url, access_token")
    .eq("id", integrationId)
    .single();

  if (!integration?.access_token) return { created: 0, updated: 0, errors: ["Integration not found"] };

  await admin.from("merchant_integrations").update({ status: "syncing" }).eq("id", integrationId);

  let created = 0;
  let updated = 0;
  const errors: string[] = [];

  try {
    const wooProducts = await fetchWooProducts(integration.shop_url, integration.access_token);

    for (const wp of wooProducts) {
      try {
        let variations: WooVariation[] = [];
        if (wp.type === "variable" && wp.variations?.length > 0) {
          variations = await fetchWooVariations(integration.shop_url, integration.access_token, wp.id);
        }
        const normalized = normalizeWooProduct(wp, variations);
        await upsertProduct(admin, normalized, integration.merchant_id, integrationId);
        created++;
      } catch (e) {
        errors.push(`"${wp.name}": ${e instanceof Error ? e.message : "fel"}`);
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
  normalized: ReturnType<typeof normalizeWooProduct>,
  merchantId: string,
  integrationId: string,
) {
  const { data: existingProduct } = await admin
    .from("products")
    .select("id")
    .eq("platform_product_id", normalized.platform_product_id)
    .eq("merchant_id", merchantId)
    .maybeSingle();

  let productId: string;

  if (existingProduct) {
    await admin.from("products").update({
      title: normalized.title,
      description: normalized.description,
      base_price: normalized.base_price,
      compare_at_price: normalized.compare_at_price,
      tags: normalized.tags,
      product_type: normalized.product_type,
      weight_grams: normalized.weight_grams,
    }).eq("id", existingProduct.id);
    productId = existingProduct.id;
    await admin.from("product_variants").delete().eq("product_id", productId);
    await admin.from("product_images").delete().eq("product_id", productId);
  } else {
    let slug = normalized.slug;
    const { data: conflict } = await admin.from("products").select("id").eq("slug", slug).maybeSingle();
    if (conflict) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

    const { data: created, error } = await admin.from("products").insert({
      merchant_id: merchantId,
      integration_id: integrationId,
      platform_product_id: normalized.platform_product_id,
      title: normalized.title,
      description: normalized.description,
      slug,
      base_price: normalized.base_price,
      compare_at_price: normalized.compare_at_price,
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
        platform_inventory_item_id: null,
      })),
    );
  }

  if (normalized.imageUrls.length > 0) {
    await admin.from("product_images").insert(
      normalized.imageUrls.map((url, i) => ({ product_id: productId, url, sort_order: i })),
    );
  }
}

export async function deductWooInventory(
  siteUrl: string,
  encodedCreds: string,
  items: Array<{ platform_variant_id: string; qty: number }>,
): Promise<void> {
  for (const item of items) {
    const isSimple = !item.platform_variant_id.includes("-");
    const base = siteUrl.replace(/\/$/, "");

    // Fetch current stock
    const getPath = isSimple
      ? `/wp-json/wc/v3/products/${item.platform_variant_id}`
      : `/wp-json/wc/v3/products/variations/${item.platform_variant_id}`;

    const getRes = await fetch(`${base}${getPath}`, { headers: wooHeaders(encodedCreds) });
    if (!getRes.ok) continue;
    const current = await getRes.json();
    const currentQty: number = current.stock_quantity ?? 0;

    const putRes = await fetch(`${base}${getPath}`, {
      method: "PUT",
      headers: wooHeaders(encodedCreds),
      body: JSON.stringify({ manage_stock: true, stock_quantity: Math.max(0, currentQty - item.qty) }),
    });
    if (!putRes.ok) console.error(`WooCommerce inventory update failed for variant ${item.platform_variant_id}`);
  }
}

export async function syncSingleWooProduct(integrationId: string, wooProductId: string): Promise<void> {
  const admin = createAdminClient();
  const { data: integration } = await admin
    .from("merchant_integrations")
    .select("merchant_id, shop_url, access_token")
    .eq("id", integrationId)
    .single();
  if (!integration?.access_token) return;

  const res = await wooGet(integration.shop_url, integration.access_token, `/products/${wooProductId}`);
  if (!res.ok) return;
  const wp: WooProduct = await res.json();

  let variations: WooVariation[] = [];
  if (wp.type === "variable") {
    variations = await fetchWooVariations(integration.shop_url, integration.access_token, wp.id);
  }
  const normalized = normalizeWooProduct(wp, variations);
  await upsertProduct(admin, normalized, integration.merchant_id, integrationId);
}
