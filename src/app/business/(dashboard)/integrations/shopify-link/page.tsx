import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getMerchantForUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { syncShopifyProducts, registerShopifyWebhooks } from "@/lib/sync/shopify";
import Link from "next/link";

export default async function ShopifyLinkPage({
  searchParams,
}: {
  searchParams: Promise<{ shop?: string }>;
}) {
  const { shop } = await searchParams;
  const merchant = await getMerchantForUser();

  if (!merchant) {
    // Not logged in — redirect to login, then come back
    redirect(`/login?redirect=/business/integrations/shopify-link${shop ? `?shop=${encodeURIComponent(shop)}` : ""}`);
  }

  // Merchant is now logged in — check for pending token in cookie
  const cookieStore = await cookies();
  const pendingToken = cookieStore.get("shopify_pending_token")?.value;
  const pendingShop = cookieStore.get("shopify_pending_shop")?.value ?? shop ?? "";

  if (!pendingToken || !pendingShop) {
    // No pending token — nothing to link
    redirect("/business/integrations");
  }

  // Link: upsert integration record
  const admin = createAdminClient();
  const { data: integration, error } = await admin
    .from("merchant_integrations")
    .upsert({
      merchant_id: merchant.id,
      platform: "shopify",
      shop_url: pendingShop,
      access_token: pendingToken,
      status: "connected",
    }, { onConflict: "merchant_id,platform" })
    .select("id")
    .single();

  if (error || !integration) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <p className="text-destructive">Kunde inte länka Shopify-butiken. Försök igen.</p>
        <Link href="/business/integrations" className="mt-4 block text-sm underline">
          Tillbaka till integrationer
        </Link>
      </div>
    );
  }

  // Fire and forget sync + webhooks
  registerShopifyWebhooks(pendingShop, pendingToken).catch(() => {});
  syncShopifyProducts(integration.id).catch(() => {});

  redirect("/business/integrations?connected=shopify");
}
