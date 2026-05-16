import { redirect } from "next/navigation";
import { getMerchantForUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { CheckCircle2, Circle, AlertCircle, Loader2, ShoppingBag, Store } from "lucide-react";
import { WooConnectForm } from "./woo-connect-form";
import { ShopifyConnectForm } from "./shopify-connect-form";
import { IntegrationActionsBar } from "./integration-actions-bar";

type Integration = {
  id: string;
  platform: string;
  shop_url: string;
  status: string;
  last_synced_at: string | null;
  product_count: number | null;
  error_message: string | null;
};

function StatusBadge({ status }: { status: string }) {
  if (status === "connected") {
    return (
      <span className="inline-flex items-center gap-1 text-sm text-emerald-700">
        <CheckCircle2 className="h-4 w-4" /> Ansluten
      </span>
    );
  }
  if (status === "syncing") {
    return (
      <span className="inline-flex items-center gap-1 text-sm text-blue-700">
        <Loader2 className="h-4 w-4 animate-spin" /> Synkar...
      </span>
    );
  }
  if (status === "error") {
    return (
      <span className="inline-flex items-center gap-1 text-sm text-destructive">
        <AlertCircle className="h-4 w-4" /> Fel
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
      <Circle className="h-4 w-4" /> Ej ansluten
    </span>
  );
}

export default async function IntegrationsPage() {
  const merchant = await getMerchantForUser();
  if (!merchant) redirect("/business/dashboard");

  const admin = createAdminClient();
  const { data: integrations } = await admin
    .from("merchant_integrations")
    .select("id, platform, shop_url, status, last_synced_at, product_count, error_message")
    .eq("merchant_id", merchant.id);

  const shopifyInt = (integrations ?? []).find((i: Integration) => i.platform === "shopify") as Integration | undefined;
  const wooInt = (integrations ?? []).find((i: Integration) => i.platform === "woocommerce") as Integration | undefined;

  const connectedParam = typeof globalThis !== "undefined" ? undefined : undefined; // used by client

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Integrationer</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Koppla din Shopify- eller WooCommerce-butik för att synka produkter och lager automatiskt.
        </p>
      </div>

      {/* Shopify */}
      <section className="rounded-xl border bg-card p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#96bf48]/10">
              <ShoppingBag className="h-5 w-5 text-[#96bf48]" />
            </div>
            <div>
              <h2 className="font-semibold">Shopify</h2>
              <p className="text-xs text-muted-foreground">Installera Nordmark-appen via Shopify App Store</p>
            </div>
          </div>
          <StatusBadge status={shopifyInt?.status ?? "disconnected"} />
        </div>

        {shopifyInt ? (
          <div className="mt-4 space-y-3">
            <div className="rounded-lg bg-muted/50 px-4 py-3 text-sm">
              <p className="font-medium">{shopifyInt.shop_url}</p>
              <p className="text-muted-foreground">
                {shopifyInt.product_count ?? 0} produkter importerade
                {shopifyInt.last_synced_at
                  ? ` · Senast synkad ${new Date(shopifyInt.last_synced_at).toLocaleString("sv-SE", { dateStyle: "short", timeStyle: "short" })}`
                  : ""}
              </p>
              {shopifyInt.error_message && (
                <p className="mt-1 text-destructive">{shopifyInt.error_message}</p>
              )}
            </div>
            <IntegrationActionsBar integrationId={shopifyInt.id} />
          </div>
        ) : (
          <div className="mt-4">
            <p className="mb-4 text-sm text-muted-foreground">
              Ange din Shopify-butiksadress så skickas du vidare till Shopify för att godkänna anslutningen.
              Dina produkter och lager importeras sedan automatiskt.
            </p>
            <ShopifyConnectForm />
          </div>
        )}
      </section>

      {/* WooCommerce */}
      <section className="rounded-xl border bg-card p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#7f54b3]/10">
              <Store className="h-5 w-5 text-[#7f54b3]" />
            </div>
            <div>
              <h2 className="font-semibold">WooCommerce</h2>
              <p className="text-xs text-muted-foreground">Anslut med REST API-nycklar</p>
            </div>
          </div>
          <StatusBadge status={wooInt?.status ?? "disconnected"} />
        </div>

        {wooInt ? (
          <div className="mt-4 space-y-3">
            <div className="rounded-lg bg-muted/50 px-4 py-3 text-sm">
              <p className="font-medium">{wooInt.shop_url}</p>
              <p className="text-muted-foreground">
                {wooInt.product_count ?? 0} produkter importerade
                {wooInt.last_synced_at
                  ? ` · Senast synkad ${new Date(wooInt.last_synced_at).toLocaleString("sv-SE", { dateStyle: "short", timeStyle: "short" })}`
                  : ""}
              </p>
              {wooInt.error_message && (
                <p className="mt-1 text-destructive">{wooInt.error_message}</p>
              )}
            </div>
            <IntegrationActionsBar integrationId={wooInt.id} />
          </div>
        ) : (
          <div className="mt-4">
            <WooConnectForm />
          </div>
        )}
      </section>
    </div>
  );
}
