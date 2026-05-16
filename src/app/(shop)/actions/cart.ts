"use server";

import { revalidatePath } from "next/cache";
import { addToCart, removeCartItem, updateCartItemQty } from "@/lib/cart";

export async function addToCartAction(variantId: string, qty = 1) {
  if (!variantId) return { error: "Saknar variant" };
  await addToCart(variantId, qty);
  revalidatePath("/cart");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateCartItemAction(itemId: string, qty: number) {
  await updateCartItemQty(itemId, qty);
  revalidatePath("/cart");
  revalidatePath("/", "layout");
}

export async function removeCartItemAction(itemId: string) {
  await removeCartItem(itemId);
  revalidatePath("/cart");
  revalidatePath("/", "layout");
}
