import { createHmac } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { syncSingleShopifyProduct } from "@/lib/sync/shopify";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const hmacHeader = req.headers.get("x-shopify-hmac-sha256") ?? "";
  const topic = req.headers.get("x-shopify-topic") ?? "";
  const shopDomain = req.headers.get("x-shopify-shop-domain") ?? "";

  const clientSecret = process.env.SHOPIFY_CLIENT_SECRET;
  if (!clientSecret) return NextResponse.json({ ok: false }, { status: 500 });

  // Verify HMAC
  const digest = createHmac("sha256", clientSecret).update(rawBody).digest("base64");
  if (digest !== hmacHeader) {
    return NextResponse.json({ error: "invalid hmac" }, { status: 401 });
  }

  const admin = createAdminClient();

  // Find integration by shop domain
  const { data: integration } = await admin
    .from("merchant_integrations")
    .select("id, merchant_id")
    .eq("shop_url", shopDomain)
    .eq("platform", "shopify")
    .maybeSingle();

  if (!integration) return NextResponse.json({ ok: true }); // unknown shop, ignore

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ ok: true });
  }

  if (topic === "products/update") {
    const productId = String(payload.id ?? "");
    if (productId) {
      syncSingleShopifyProduct(integration.id, productId).catch(() => {});
    }
  } else if (topic === "products/delete") {
    const productId = String(payload.id ?? "");
    if (productId) {
      await admin
        .from("products")
        .update({ status: "archived" })
        .eq("platform_product_id", productId)
        .eq("merchant_id", integration.merchant_id);
    }
  } else if (topic === "inventory_levels/update") {
    const inventoryItemId = String(payload.inventory_item_id ?? "");
    const available = typeof payload.available === "number" ? payload.available : null;
    if (inventoryItemId && available !== null) {
      await admin
        .from("product_variants")
        .update({ stock_qty: Math.max(0, available) })
        .eq("platform_inventory_item_id", inventoryItemId);
    }
  }

  return NextResponse.json({ ok: true });
}
