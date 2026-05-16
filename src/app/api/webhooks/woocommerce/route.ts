import { createHmac } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { syncSingleWooProduct } from "@/lib/sync/woocommerce";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const sigHeader = req.headers.get("x-wc-webhook-signature") ?? "";
  const topic = req.headers.get("x-wc-webhook-topic") ?? "";
  const source = req.headers.get("x-wc-webhook-source") ?? "";

  const admin = createAdminClient();

  // Find integration by site URL (source header may have trailing slash)
  const normalizedSource = source.replace(/\/$/, "");
  const { data: integration } = await admin
    .from("merchant_integrations")
    .select("id, merchant_id, access_token")
    .ilike("shop_url", normalizedSource)
    .eq("platform", "woocommerce")
    .maybeSingle();

  if (!integration?.access_token) return NextResponse.json({ ok: true });

  // Verify HMAC using stored consumer secret
  const digest = createHmac("sha256", integration.access_token).update(rawBody).digest("base64");
  if (digest !== sigHeader) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ ok: true });
  }

  if (topic === "product.updated" || topic === "product.created") {
    const productId = String(payload.id ?? "");
    if (productId) {
      syncSingleWooProduct(integration.id, productId).catch(() => {});
    }
  } else if (topic === "product.deleted") {
    const productId = String(payload.id ?? "");
    if (productId) {
      await admin
        .from("products")
        .update({ status: "archived" })
        .eq("platform_product_id", productId)
        .eq("merchant_id", integration.merchant_id);
    }
  }

  return NextResponse.json({ ok: true });
}
