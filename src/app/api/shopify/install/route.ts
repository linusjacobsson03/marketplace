import { createHmac } from "crypto";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const shop = searchParams.get("shop") ?? "";
  const hmac = searchParams.get("hmac") ?? "";
  const _timestamp = searchParams.get("timestamp") ?? "";

  // Validate shop format
  if (!/^[a-zA-Z0-9-]+\.myshopify\.com$/.test(shop)) {
    return new NextResponse("Invalid shop parameter", { status: 400 });
  }

  const clientSecret = process.env.SHOPIFY_CLIENT_SECRET;
  const clientId = process.env.SHOPIFY_CLIENT_ID;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (!clientSecret || !clientId || !appUrl) {
    return new NextResponse("Shopify integration not configured", { status: 503 });
  }

  // Verify HMAC from Shopify (when Shopify initiates the install)
  if (hmac) {
    const params = new URLSearchParams(searchParams);
    params.delete("hmac");
    params.sort();
    const message = params.toString();
    const digest = createHmac("sha256", clientSecret).update(message).digest("hex");
    if (digest !== hmac) {
      return new NextResponse("HMAC validation failed", { status: 401 });
    }
  }

  // Build authorization URL
  const nonce = crypto.randomUUID().replace(/-/g, "");
  const scopes = "read_products,read_inventory,read_locations,write_inventory";
  const redirectUri = `${appUrl}/api/shopify/callback`;

  const authUrl = new URL(`https://${shop}/admin/oauth/authorize`);
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("scope", scopes);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("state", nonce);

  const response = NextResponse.redirect(authUrl.toString());
  // Store nonce in a short-lived cookie for CSRF validation
  response.cookies.set("shopify_oauth_nonce", nonce, { httpOnly: true, maxAge: 600, sameSite: "lax" });
  return response;
}
