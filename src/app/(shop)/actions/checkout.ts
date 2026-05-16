"use server";

import { getCartLines, type CartLine } from "@/lib/cart";
import { clearCheckoutDiscount, getCheckoutDiscount } from "@/lib/checkout-discount-cookie";
import { createClient } from "@/lib/supabase/server";
import { stripe, calculatePlatformFee } from "@/lib/stripe";

type Result = { error?: string; url?: string; redirect?: string };

export async function startCheckoutAction(): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { redirect: "/login?redirect=/cart" };

  const { items } = await getCartLines();
  if (items.length === 0) return { error: "Varukorgen är tom" };

  // Gruppera per handlare och starta checkout för första gruppen som inte redan är checkad ut.
  const groups = new Map<string, CartLine[]>();
  for (const it of items) {
    const mid = it.variant.product.merchant?.id;
    if (!mid) return { error: "Saknar handlare för en av produkterna" };
    const arr = groups.get(mid) ?? [];
    arr.push(it);
    groups.set(mid, arr);
  }

  // Plocka första handlaren
  const [merchantId, lines] = groups.entries().next().value as [string, CartLine[]];
  const merchant = lines[0].variant.product.merchant!;

  // Hämta merchant från databasen för stripe_account_id
  const { data: m } = await supabase
    .from("merchants")
    .select("id, store_name, stripe_account_id, onboarding_complete, approved")
    .eq("id", merchantId)
    .maybeSingle();

  if (!m || !m.stripe_account_id || !m.onboarding_complete) {
    return { error: `Handlaren ${merchant.store_name} kan inte ta emot betalningar just nu` };
  }

  function effectiveUnit(l: CartLine) {
    if (
      l.price_mode === "wholesale" &&
      l.variant.wholesale_price &&
      l.variant.wholesale_price > 0
    ) {
      return l.variant.wholesale_price;
    }
    return l.variant.price;
  }

  const subtotal = lines.reduce((sum, l) => sum + l.qty * effectiveUnit(l), 0);

  let discountAmount = 0;
  let discountCodeId: string | null = null;
  const applied = await getCheckoutDiscount();
  if (applied && applied.merchantId === merchantId) {
    const { data: drows } = await supabase.rpc("get_discount_for_checkout", {
      p_discount_id: applied.discountCodeId,
      p_merchant_id: merchantId,
    });
    const dc = (drows as unknown as Record<string, unknown>[] | null)?.[0] as
      | {
          id: string;
          percent_off: number;
          min_subtotal_kr: number;
          active: boolean;
          expires_at: string | null;
          max_redemptions: number | null;
          redemption_count: number;
        }
      | undefined;
    if (
      dc &&
      dc.active &&
      (!dc.expires_at || new Date(dc.expires_at) >= new Date()) &&
      (dc.max_redemptions == null || dc.redemption_count < dc.max_redemptions) &&
      subtotal >= (dc.min_subtotal_kr ?? 0)
    ) {
      discountAmount = Math.floor((subtotal * dc.percent_off) / 100);
      discountCodeId = dc.id;
    }
  }

  const subtotalAfter = subtotal - discountAmount;
  if (subtotalAfter <= 0) {
    return { error: "Orderbeloppet efter rabatt måste vara större än 0" };
  }

  const shipping = subtotalAfter >= 500 ? 0 : 49;
  const total = subtotalAfter + shipping;
  const fee = calculatePlatformFee(total);
  const orderType: "retail" | "wholesale" = lines.some((l) => l.price_mode === "wholesale")
    ? "wholesale"
    : "retail";

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const productLineItems = lines.map((l) => ({
    quantity: l.qty,
    price_data: {
      currency: "sek",
      unit_amount: effectiveUnit(l) * 100,
      product_data: {
        name: l.variant.product.title,
        description:
          [l.variant.color, l.variant.size, l.price_mode === "wholesale" ? "B2B-pris" : null]
            .filter(Boolean)
            .join(" / ") || undefined,
        metadata: {
          variant_id: l.variant.id,
          product_id: l.variant.product.id,
          price_mode: l.price_mode,
        },
      },
    },
  }));

  const line_items = [...productLineItems];
  if (discountAmount > 0 && applied) {
    line_items.push({
      quantity: 1,
      price_data: {
        currency: "sek",
        unit_amount: -discountAmount * 100,
        product_data: {
          name: `Rabatt (${applied.code})`,
          description: "Rabattkod",
          metadata: {
            variant_id: "discount",
            product_id: "discount",
            price_mode: "retail",
          },
        },
      },
    });
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      currency: "sek",
      payment_method_types: ["card"],
      customer_email: user.email,
      success_url: `${baseUrl}/order/{CHECKOUT_SESSION_ID}?status=success`,
      cancel_url: `${baseUrl}/cart`,
      shipping_address_collection: { allowed_countries: ["SE", "NO", "DK", "FI"] },
      shipping_options: [
        {
          shipping_rate_data: {
            type: "fixed_amount",
            fixed_amount: { amount: shipping * 100, currency: "sek" },
            display_name: shipping === 0 ? "Fri frakt" : "Standardfrakt 1-3 dagar",
          },
        },
      ],
      line_items,
      payment_intent_data: {
        application_fee_amount: fee * 100,
        transfer_data: { destination: m.stripe_account_id },
        metadata: {
          merchant_id: merchantId,
          user_id: user.id,
          order_type: orderType,
        },
      },
      metadata: {
        merchant_id: merchantId,
        user_id: user.id,
        order_type: orderType,
        discount_code_id: discountCodeId ?? "",
        discount_amount_kr: String(discountAmount),
        cart_lines: JSON.stringify(
          lines.map((l) => ({
            variant_id: l.variant.id,
            qty: l.qty,
            unit_price: effectiveUnit(l),
            price_mode: l.price_mode,
            title: l.variant.product.title,
            sku: l.variant.sku,
            size: l.variant.size,
            color: l.variant.color,
            product_slug: l.variant.product.slug,
          })),
        ).slice(0, 4900),
      },
    });

    await clearCheckoutDiscount();
    return { url: session.url ?? undefined };
  } catch (err) {
    console.error("[checkout]", err);
    return { error: "Kunde inte starta kassan. Försök igen." };
  }
}
