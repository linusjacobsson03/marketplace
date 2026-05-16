"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { clearCheckoutDiscount, setCheckoutDiscount } from "@/lib/checkout-discount-cookie";
import { getCartLines } from "@/lib/cart";

export type DiscountFormState = { error?: string; ok?: string };

export async function applyCheckoutDiscountAction(_prev: DiscountFormState, formData: FormData): Promise<DiscountFormState> {
  const code = String(formData.get("code") ?? "").trim();
  if (!code) return { error: "Ange en kod" };

  const { items } = await getCartLines();
  if (items.length === 0) return { error: "Varukorgen är tom" };

  const merchantId = items[0].variant.product.merchant?.id;
  if (!merchantId) return { error: "Saknar handlare" };

  const supabase = await createClient();
  const { data: drows } = await supabase.rpc("validate_merchant_discount", {
    p_merchant_id: merchantId,
    p_code: code,
  });
  const row = (drows as unknown as Record<string, unknown>[] | null)?.[0] as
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

  if (!row || !row.active) return { error: "Ogiltig eller inaktiv kod" };

  function effectiveUnit(it: (typeof items)[number]) {
    if (it.price_mode === "wholesale" && it.variant.wholesale_price && it.variant.wholesale_price > 0) {
      return it.variant.wholesale_price;
    }
    return it.variant.price;
  }
  const subtotal = items.filter((i) => i.variant.product.merchant?.id === merchantId).reduce((s, it) => s + it.qty * effectiveUnit(it), 0);
  if (subtotal < (row.min_subtotal_kr ?? 0)) {
    return { error: `Minimibelopp ${row.min_subtotal_kr} kr för denna kod` };
  }

  await setCheckoutDiscount({
    merchantId,
    discountCodeId: row.id,
    code: code.trim(),
    percentOff: row.percent_off,
  });
  revalidatePath("/cart");
  return { ok: "Rabatt tillagd för nästa betalning." };
}

export async function clearCheckoutDiscountAction(): Promise<void> {
  await clearCheckoutDiscount();
  revalidatePath("/cart");
}
