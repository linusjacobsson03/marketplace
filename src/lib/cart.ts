import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const CART_COOKIE = "nordmark_cart_session";

async function getOrCreateSessionId(): Promise<string> {
  const store = await cookies();
  const existing = store.get(CART_COOKIE)?.value;
  if (existing) return existing;
  const sid = randomUUID();
  store.set(CART_COOKIE, sid, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
  return sid;
}

async function getOrCreateCart() {
  const supabase = await createClient();
  const admin = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: existing } = await admin.from("carts").select("*").eq("user_id", user.id).maybeSingle();
    if (existing) {
      const store = await cookies();
      const sid = store.get(CART_COOKIE)?.value;
      if (sid) {
        const { data: anonCart } = await admin.from("carts").select("id").eq("session_id", sid).maybeSingle();
        if (anonCart && anonCart.id !== existing.id) {
          await admin.from("cart_items").update({ cart_id: existing.id }).eq("cart_id", anonCart.id);
          await admin.from("carts").delete().eq("id", anonCart.id);
        }
      }
      return existing;
    }
    const { data: created } = await admin
      .from("carts")
      .insert({ user_id: user.id })
      .select("*")
      .single();
    return created!;
  }

  const sid = await getOrCreateSessionId();
  const { data: existing } = await admin.from("carts").select("*").eq("session_id", sid).maybeSingle();
  if (existing) return existing;
  const { data: created } = await admin
    .from("carts")
    .insert({ session_id: sid })
    .select("*")
    .single();
  return created!;
}

export async function getCartItemCount(): Promise<number> {
  try {
    const admin = createAdminClient();
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const store = await cookies();
    const sid = store.get(CART_COOKIE)?.value;

    let cartId: string | null = null;
    if (user) {
      const { data } = await admin.from("carts").select("id").eq("user_id", user.id).maybeSingle();
      cartId = data?.id ?? null;
    } else if (sid) {
      const { data } = await admin.from("carts").select("id").eq("session_id", sid).maybeSingle();
      cartId = data?.id ?? null;
    }
    if (!cartId) return 0;

    const { data: items } = await admin.from("cart_items").select("qty").eq("cart_id", cartId);
    return (items ?? []).reduce((sum, i) => sum + (i.qty ?? 0), 0);
  } catch {
    return 0;
  }
}

export type CartLine = {
  id: string;
  qty: number;
  price_mode: "retail" | "wholesale";
  variant: {
    id: string;
    sku: string;
    size: string | null;
    color: string | null;
    price: number;
    stock_qty: number;
    wholesale_price: number | null;
    wholesale_min_qty: number;
    product: {
      id: string;
      slug: string;
      title: string;
      currency: string;
      merchant: {
        id: string;
        store_name: string;
        slug: string;
        wholesale_enabled: boolean;
      } | null;
      product_images: { url: string; sort_order: number }[];
    };
  };
};

export async function getCartLines(): Promise<{ cartId: string | null; items: CartLine[] }> {
  const admin = createAdminClient();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const store = await cookies();
  const sid = store.get(CART_COOKIE)?.value;

  let cartId: string | null = null;
  if (user) {
    const { data } = await admin.from("carts").select("id").eq("user_id", user.id).maybeSingle();
    cartId = data?.id ?? null;
  } else if (sid) {
    const { data } = await admin.from("carts").select("id").eq("session_id", sid).maybeSingle();
    cartId = data?.id ?? null;
  }
  if (!cartId) return { cartId: null, items: [] };

  const { data } = await admin
    .from("cart_items")
    .select(
      `id, qty, price_mode,
       variant:product_variants(id, sku, size, color, price, stock_qty, wholesale_price, wholesale_min_qty,
         product:products(id, slug, title, currency,
           merchant:merchants(id, store_name, slug, wholesale_enabled),
           product_images(url, sort_order)))`,
    )
    .eq("cart_id", cartId)
    .order("created_at", { ascending: true });

  const items = (data ?? []) as unknown as CartLine[];
  return { cartId, items };
}

export async function addToCart(variantId: string, qty = 1) {
  const admin = createAdminClient();
  const cart = await getOrCreateCart();

  // Avgör om wholesale-pris ska användas (kräver godkänd B2B + handlare som tillåter)
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let priceMode: "retail" | "wholesale" = "retail";
  if (user) {
    const { data: profile } = await admin
      .from("profiles")
      .select("account_type, wholesale_status")
      .eq("id", user.id)
      .maybeSingle();
    if (profile?.account_type === "wholesale" && profile.wholesale_status === "approved") {
      const { data: v } = await admin
        .from("product_variants")
        .select("wholesale_price, wholesale_min_qty, products(merchant_id, merchants(wholesale_enabled))")
        .eq("id", variantId)
        .maybeSingle();
      const rec = v as
        | (null
            | {
                wholesale_price: number | null;
                wholesale_min_qty: number;
                products: { merchant_id: string; merchants: { wholesale_enabled: boolean } } | null;
              })
        | null;
      if (
        rec?.wholesale_price &&
        rec.wholesale_price > 0 &&
        rec.products?.merchants?.wholesale_enabled &&
        qty >= (rec.wholesale_min_qty ?? 1)
      ) {
        priceMode = "wholesale";
      }
    }
  }

  const { data: existing } = await admin
    .from("cart_items")
    .select("id, qty")
    .eq("cart_id", cart.id)
    .eq("variant_id", variantId)
    .maybeSingle();

  if (existing) {
    await admin
      .from("cart_items")
      .update({ qty: existing.qty + qty, price_mode: priceMode })
      .eq("id", existing.id);
  } else {
    await admin
      .from("cart_items")
      .insert({ cart_id: cart.id, variant_id: variantId, qty, price_mode: priceMode });
  }
  await admin.from("carts").update({ updated_at: new Date().toISOString() }).eq("id", cart.id);
}

export async function updateCartItemQty(itemId: string, qty: number) {
  const admin = createAdminClient();
  if (qty <= 0) {
    await admin.from("cart_items").delete().eq("id", itemId);
    return;
  }
  await admin.from("cart_items").update({ qty }).eq("id", itemId);
}

export async function removeCartItem(itemId: string) {
  const admin = createAdminClient();
  await admin.from("cart_items").delete().eq("id", itemId);
}

export async function clearCart(cartId: string) {
  const admin = createAdminClient();
  await admin.from("cart_items").delete().eq("cart_id", cartId);
}
