import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { stripe, calculatePlatformFee } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";
import { deductShopifyInventory } from "@/lib/sync/shopify";
import { deductWooInventory } from "@/lib/sync/woocommerce";

export const runtime = "nodejs";

type CartLineMeta = {
  variant_id: string;
  qty: number;
  unit_price: number;
  price_mode?: "retail" | "wholesale";
  title: string;
  sku: string;
  size: string | null;
  color: string | null;
  product_slug?: string;
};

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !secret) {
    return NextResponse.json({ error: "Saknar signatur eller webhook secret" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch (err) {
    console.error("[stripe-webhook] signature error", err);
    return NextResponse.json({ error: "Ogiltig signatur" }, { status: 400 });
  }

  const admin = createAdminClient();

  // Idempotens
  const { data: existing } = await admin
    .from("webhook_events")
    .select("id")
    .eq("stripe_event_id", event.id)
    .maybeSingle();
  if (existing) return NextResponse.json({ received: true, duplicate: true });

  await admin
    .from("webhook_events")
    .insert({ stripe_event_id: event.id, type: event.type, payload: event as unknown as Record<string, unknown> });

  try {
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutSessionCompleted(event.data.object as Stripe.Checkout.Session, admin);
        break;
      case "account.updated":
        await handleAccountUpdated(event.data.object as Stripe.Account, admin);
        break;
      default:
        break;
    }
  } catch (err) {
    console.error(`[stripe-webhook] error handling ${event.type}`, err);
    return NextResponse.json({ error: "Webhook handler error" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session, admin: ReturnType<typeof createAdminClient>) {
  if (session.payment_status !== "paid") return;

  const merchantId = session.metadata?.merchant_id as string | undefined;
  const userId = session.metadata?.user_id as string | undefined;
  const cartLinesRaw = session.metadata?.cart_lines as string | undefined;

  if (!merchantId || !userId || !cartLinesRaw) {
    console.warn("[checkout.session.completed] saknar metadata", session.id);
    return;
  }

  let cartLines: CartLineMeta[] = [];
  try {
    cartLines = JSON.parse(cartLinesRaw) as CartLineMeta[];
  } catch {
    console.error("[checkout.session.completed] kunde inte parsa cart_lines", session.id);
    return;
  }

  const subtotal = cartLines.reduce((s, l) => s + l.unit_price * l.qty, 0);
  const total = (session.amount_total ?? 0) / 100;
  const shippingTotal = (session.shipping_cost?.amount_total ?? 0) / 100;
  const fee = calculatePlatformFee(total);
  const discountAmountKr = Math.max(0, parseInt(String(session.metadata?.discount_amount_kr ?? "0"), 10) || 0);
  const discountCodeRaw = session.metadata?.discount_code_id as string | undefined;
  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const discountCodeId = discountCodeRaw && uuidRe.test(discountCodeRaw) ? discountCodeRaw : null;

  const shippingAddress = session.shipping_details?.address
    ? {
        name: session.shipping_details.name,
        line1: session.shipping_details.address.line1,
        line2: session.shipping_details.address.line2,
        postal_code: session.shipping_details.address.postal_code,
        city: session.shipping_details.address.city,
        country: session.shipping_details.address.country,
      }
    : null;

  // Skapa order (idempotent via stripe_session_id unique)
  const { data: existingOrder } = await admin
    .from("orders")
    .select("id")
    .eq("stripe_session_id", session.id)
    .maybeSingle();

  if (existingOrder) return;

  const orderType: "retail" | "wholesale" =
    (session.metadata?.order_type as "retail" | "wholesale") ||
    (cartLines.some((l) => l.price_mode === "wholesale") ? "wholesale" : "retail");

  const { data: order, error: orderErr } = await admin
    .from("orders")
    .insert({
      user_id: userId,
      merchant_id: merchantId,
      stripe_session_id: session.id,
      stripe_payment_intent_id:
        typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null,
      status: "paid",
      order_type: orderType,
      subtotal,
      fee,
      shipping: shippingTotal,
      total,
      currency: (session.currency ?? "sek").toUpperCase(),
      shipping_address: shippingAddress,
      customer_email: session.customer_details?.email ?? null,
      discount_code_id: discountCodeId,
      discount_amount_kr: discountAmountKr,
    })
    .select("id")
    .single();

  if (orderErr || !order) {
    console.error("[checkout.session.completed] kunde inte skapa order", orderErr);
    return;
  }

  const orderItems = cartLines.map((l) => ({
    order_id: order.id,
    variant_id: l.variant_id,
    qty: l.qty,
    unit_price: l.unit_price,
    price_mode: l.price_mode ?? "retail",
    snapshot: {
      title: l.title,
      sku: l.sku,
      size: l.size,
      color: l.color,
      product_slug: l.product_slug,
      price_mode: l.price_mode ?? "retail",
    },
  }));

  await admin.from("order_items").insert(orderItems);

  if (discountCodeId) {
    const { data: dc } = await admin
      .from("merchant_discount_codes")
      .select("redemption_count")
      .eq("id", discountCodeId)
      .maybeSingle();
    if (dc) {
      await admin
        .from("merchant_discount_codes")
        .update({ redemption_count: (dc.redemption_count ?? 0) + 1 })
        .eq("id", discountCodeId);
    }
  }

  // Minska lager
  for (const l of cartLines) {
    const { data: variant } = await admin
      .from("product_variants")
      .select("stock_qty")
      .eq("id", l.variant_id)
      .maybeSingle();
    if (variant) {
      await admin
        .from("product_variants")
        .update({ stock_qty: Math.max(0, variant.stock_qty - l.qty) })
        .eq("id", l.variant_id);
    }
  }

  // Töm köpta items från användarens cart
  const { data: cart } = await admin.from("carts").select("id").eq("user_id", userId).maybeSingle();
  if (cart) {
    const variantIds = cartLines.map((l) => l.variant_id);
    await admin.from("cart_items").delete().eq("cart_id", cart.id).in("variant_id", variantIds);
  }

  // Deduct inventory in connected platform integration (fire and forget)
  const { data: integration } = await admin
    .from("merchant_integrations")
    .select("platform, shop_url, access_token")
    .eq("merchant_id", merchantId)
    .eq("status", "connected")
    .maybeSingle();

  if (integration?.access_token) {
    const variantIds = cartLines.map((l) => l.variant_id);
    const { data: variants } = await admin
      .from("product_variants")
      .select("id, platform_variant_id, platform_inventory_item_id")
      .in("id", variantIds);

    if (variants && variants.length > 0) {
      const deductItems = cartLines
        .map((l) => {
          const v = variants.find((pv) => pv.id === l.variant_id);
          return {
            platform_variant_id: v?.platform_variant_id ?? null,
            platform_inventory_item_id: v?.platform_inventory_item_id ?? null,
            qty: l.qty,
          };
        })
        .filter((i) => i.platform_variant_id);

      if (deductItems.length > 0) {
        if (integration.platform === "shopify") {
          deductShopifyInventory(integration.shop_url, integration.access_token, deductItems).catch(() => {});
        } else if (integration.platform === "woocommerce") {
          deductWooInventory(integration.shop_url, integration.access_token, deductItems).catch(() => {});
        }
      }
    }
  }
}

async function handleAccountUpdated(account: Stripe.Account, admin: ReturnType<typeof createAdminClient>) {
  const ready = !!(account.charges_enabled && account.details_submitted && account.payouts_enabled);
  await admin
    .from("merchants")
    .update({ onboarding_complete: ready })
    .eq("stripe_account_id", account.id);
}
