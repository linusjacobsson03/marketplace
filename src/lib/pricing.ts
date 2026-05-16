import type { PriceMode, Profile } from "@/lib/supabase/types";

export type PricingContext = {
  /** Är aktuell användare en godkänd B2B-kund? */
  wholesaleApproved: boolean;
  /** Tillåter handlaren wholesale-försäljning? */
  merchantWholesaleEnabled?: boolean;
};

export function buildPricingContext(profile: Profile | null | undefined): PricingContext {
  return {
    wholesaleApproved:
      !!profile && profile.account_type === "wholesale" && profile.wholesale_status === "approved",
  };
}

export type VariantPriceInput = {
  price: number;
  wholesale_price?: number | null;
};

export type ProductPriceInput = {
  base_price: number;
  wholesale_price?: number | null;
};

export type EffectivePrice = {
  /** Priset som faktiskt ska användas (öre eller hela kronor — samma enhet som DB:n) */
  price: number;
  /** Listpriset (utan rabatt) — visas överstruket om rabatt finns */
  listPrice: number;
  /** Vilken läge användes? */
  mode: PriceMode;
  /** Procentuell besparing om wholesale-pris < retail-pris */
  savingsPercent: number;
};

/**
 * Avgör vilket pris en given user ska se/betala för en variant.
 * - Om wholesaleApproved + merchantWholesaleEnabled + variantens wholesale_price är satt och lägre → wholesale.
 * - Annars retail (variantens egna pris, fallback base_price).
 */
export function getEffectiveVariantPrice(
  variant: VariantPriceInput,
  ctx: PricingContext,
): EffectivePrice {
  const retail = variant.price;
  const wholesale = variant.wholesale_price ?? null;

  const canUseWholesale =
    ctx.wholesaleApproved &&
    ctx.merchantWholesaleEnabled !== false &&
    wholesale !== null &&
    wholesale > 0 &&
    wholesale < retail;

  if (canUseWholesale) {
    const savings = Math.round(((retail - (wholesale as number)) / retail) * 100);
    return {
      price: wholesale as number,
      listPrice: retail,
      mode: "wholesale",
      savingsPercent: savings,
    };
  }

  return { price: retail, listPrice: retail, mode: "retail", savingsPercent: 0 };
}

/** Räkna ut lägsta pris för ett produktkort (visar "från X kr"). */
export function getEffectiveProductMinPrice(
  product: ProductPriceInput,
  variants: VariantPriceInput[],
  ctx: PricingContext,
): EffectivePrice {
  if (!variants.length) {
    return getEffectiveVariantPrice({ price: product.base_price, wholesale_price: product.wholesale_price ?? null }, ctx);
  }
  const prices = variants.map((v) => getEffectiveVariantPrice(v, ctx));
  return prices.reduce((min, p) => (p.price < min.price ? p : min), prices[0]);
}
