import { createHmac } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { syncShopifyProducts, registerShopifyWebhooks } from "@/lib/sync/shopify";
import { getMerchantForUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const shop = searchParams.get("shop") ?? "";
  const code = searchParams.get("code") ?? "";
  const state = searchParams.get("state") ?? "";
  const hmac = searchParams.get("hmac") ?? "";

  const clientSecret = process.env.SHOPIFY_CLIENT_SECRET;
  const clientId = process.env.SHOPIFY_CLIENT_ID;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";

  if (!clientSecret || !clientId) {
    return new NextResponse("Shopify integration not configured", { status: 503 });
  }

  // Verify HMAC
  const params = new URLSearchParams(searchParams);
  params.delete("hmac");
  params.sort();
  const message = params.toString();
  const digest = createHmac("sha256", clientSecret).update(message).digest("hex");
  if (digest !== hmac) {
    return NextResponse.redirect(`${appUrl}/business/integrations?error=hmac`);
  }

  // Verify nonce
  const storedNonce = request.cookies.get("shopify_oauth_nonce")?.value;
  if (storedNonce && storedNonce !== state) {
    return NextResponse.redirect(`${appUrl}/business/integrations?error=nonce`);
  }

  // Exchange code for access token
  const tokenRes = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(`${appUrl}/business/integrations?error=token`);
  }

  const { access_token } = await tokenRes.json();
  if (!access_token) {
    return NextResponse.redirect(`${appUrl}/business/integrations?error=token`);
  }

  // Find Nordmark merchant (user must be logged in)
  const merchant = await getMerchantForUser();
  const admin = createAdminClient();

  if (!merchant) {
    // Not logged in — store pending token and redirect to link page
    // Store temporarily with short expiry (10 min)
    await admin.from("merchant_integrations").upsert({
      merchant_id: "00000000-0000-0000-0000-000000000000", // placeholder
      platform: "shopify",
      shop_url: shop,
      access_token,
      status: "pending",
    }, { onConflict: "merchant_id,platform" });

    const resp = NextResponse.redirect(`${appUrl}/business/integrations/shopify-link?shop=${encodeURIComponent(shop)}`);
    resp.cookies.set("shopify_pending_shop", shop, { httpOnly: true, maxAge: 600, sameSite: "lax" });
    resp.cookies.set("shopify_pending_token", access_token, { httpOnly: true, maxAge: 600, sameSite: "lax", secure: true });
    return resp;
  }

  // Upsert integration record
  const { data: integration, error: upsertErr } = await admin
    .from("merchant_integrations")
    .upsert({
      merchant_id: merchant.id,
      platform: "shopify",
      shop_url: shop,
      access_token,
      status: "connected",
    }, { onConflict: "merchant_id,platform" })
    .select("id")
    .single();

  if (upsertErr || !integration) {
    return NextResponse.redirect(`${appUrl}/business/integrations?error=db`);
  }

  // Register webhooks (fire and forget)
  registerShopifyWebhooks(shop, access_token).catch(() => {});

  // Trigger initial sync (fire and forget — UI will show status)
  syncShopifyProducts(integration.id).catch(() => {});

  const resp = NextResponse.redirect(`${appUrl}/business/integrations?connected=shopify`);
  resp.cookies.delete("shopify_oauth_nonce");
  return resp;
}
