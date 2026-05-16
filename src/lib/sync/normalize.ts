import { slugify } from "@/lib/utils";

// ── Shared types ──────────────────────────────────────────────────────────────

export type NormalizedVariant = {
  sku: string;
  size: string | null;
  color: string | null;
  price: number;
  stock_qty: number;
  barcode: string | null;
  platform_variant_id: string;
  platform_inventory_item_id: string | null;
};

export type NormalizedProduct = {
  title: string;
  description: string | null;
  slug: string;
  base_price: number;
  compare_at_price: number | null;
  brand_name: string | null;
  tags: string[];
  product_type: string | null;
  weight_grams: number | null;
  seo_title: string | null;
  seo_description: string | null;
  platform_product_id: string;
  variants: NormalizedVariant[];
  imageUrls: string[];
};

// ── Shared utilities ──────────────────────────────────────────────────────────

export function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s{2,}/g, " ")
    .trim();
}

function roundPrice(decimal: string | number | null | undefined): number {
  if (!decimal) return 0;
  return Math.round(parseFloat(String(decimal))) || 0;
}

function toGrams(value: string | number | null, unit?: string): number | null {
  const n = parseFloat(String(value ?? ""));
  if (isNaN(n) || n <= 0) return null;
  switch ((unit ?? "g").toLowerCase()) {
    case "kg": return Math.round(n * 1000);
    case "lb": return Math.round(n * 453.592);
    case "oz": return Math.round(n * 28.3495);
    default: return Math.round(n);
  }
}

function resolveOption(
  optionName: string,
  targetKeywords: string[],
): boolean {
  const lower = optionName.toLowerCase();
  return targetKeywords.some((k) => lower.includes(k));
}

// ── Shopify ───────────────────────────────────────────────────────────────────

export type ShopifyProduct = {
  id: number;
  title: string;
  body_html: string;
  vendor: string;
  product_type: string;
  tags: string;
  handle: string;
  images: Array<{ src: string; position: number }>;
  options: Array<{ name: string; position: number }>;
  variants: Array<{
    id: number;
    title: string;
    sku: string;
    price: string;
    compare_at_price: string | null;
    inventory_quantity: number;
    grams: number;
    barcode: string | null;
    inventory_item_id: number;
    option1: string | null;
    option2: string | null;
    option3: string | null;
  }>;
};

export function normalizeShopifyProduct(p: ShopifyProduct): NormalizedProduct {
  const sizeKeywords = ["size", "storlek", "størrelse", "größe", "taille"];
  const colorKeywords = ["color", "colour", "färg", "farve", "farbe", "couleur"];

  const sizeOptionIdx = p.options.findIndex((o) => resolveOption(o.name, sizeKeywords));
  const colorOptionIdx = p.options.findIndex((o) => resolveOption(o.name, colorKeywords));

  const variants: NormalizedVariant[] = p.variants.map((v, idx) => {
    const optionValues = [v.option1, v.option2, v.option3];
    const size = sizeOptionIdx >= 0 ? (optionValues[sizeOptionIdx] ?? null) : (optionValues[0] ?? null);
    const color = colorOptionIdx >= 0 ? (optionValues[colorOptionIdx] ?? null) : (optionValues[1] ?? null);
    const price = roundPrice(v.price);
    return {
      sku: v.sku || `shopify-${v.id}`,
      size: size && size !== "Default Title" ? size : null,
      color: color && color !== "Default Title" ? color : null,
      price: price > 0 ? price : roundPrice(p.variants[0]?.price),
      stock_qty: Math.max(0, v.inventory_quantity),
      barcode: v.barcode || null,
      platform_variant_id: String(v.id),
      platform_inventory_item_id: String(v.inventory_item_id),
    };
  });

  const basePrice = roundPrice(p.variants[0]?.price);
  const compareAt = roundPrice(p.variants[0]?.compare_at_price);

  const images = [...p.images]
    .sort((a, b) => a.position - b.position)
    .map((i) => i.src);

  return {
    title: p.title,
    description: p.body_html ? stripHtml(p.body_html) : null,
    slug: p.handle || slugify(p.title),
    base_price: basePrice,
    compare_at_price: compareAt > basePrice ? compareAt : null,
    brand_name: p.vendor || null,
    tags: p.tags ? p.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
    product_type: p.product_type || null,
    weight_grams: toGrams(p.variants[0]?.grams, "g"),
    seo_title: null,
    seo_description: null,
    platform_product_id: String(p.id),
    variants,
    imageUrls: images,
  };
}

// ── WooCommerce ───────────────────────────────────────────────────────────────

export type WooProduct = {
  id: number;
  name: string;
  slug: string;
  description: string;
  short_description: string;
  sku: string;
  regular_price: string;
  sale_price: string;
  weight: string;
  dimensions: { length: string; width: string; height: string };
  categories: Array<{ id: number; name: string; slug: string }>;
  tags: Array<{ id: number; name: string }>;
  images: Array<{ src: string; position: number }>;
  stock_quantity: number | null;
  manage_stock: boolean;
  type: "simple" | "variable";
  attributes: Array<{ name: string; options: string[] }>;
  variations: number[];
};

export type WooVariation = {
  id: number;
  sku: string;
  regular_price: string;
  stock_quantity: number | null;
  weight: string;
  attributes: Array<{ name: string; option: string }>;
  image: { src: string } | null;
};

export function normalizeWooProduct(
  p: WooProduct,
  variations: WooVariation[],
): NormalizedProduct {
  const sizeKeywords = ["size", "storlek", "størrelse", "größe"];
  const colorKeywords = ["color", "colour", "färg", "farve", "farbe"];

  let variants: NormalizedVariant[];

  if (p.type === "simple" || variations.length === 0) {
    variants = [{
      sku: p.sku || `woo-${p.id}`,
      size: null,
      color: null,
      price: roundPrice(p.sale_price || p.regular_price),
      stock_qty: Math.max(0, p.stock_quantity ?? 0),
      barcode: null,
      platform_variant_id: String(p.id),
      platform_inventory_item_id: null,
    }];
  } else {
    variants = variations.map((v) => {
      const size = v.attributes.find((a) => resolveOption(a.name, sizeKeywords))?.option ?? null;
      const color = v.attributes.find((a) => resolveOption(a.name, colorKeywords))?.option ?? null;
      return {
        sku: v.sku || `woo-${p.id}-${v.id}`,
        size: size || null,
        color: color || null,
        price: roundPrice(v.regular_price || p.regular_price),
        stock_qty: Math.max(0, v.stock_quantity ?? 0),
        barcode: null,
        platform_variant_id: String(v.id),
        platform_inventory_item_id: null,
      };
    });
  }

  const basePrice = roundPrice(p.sale_price || p.regular_price);
  const compareAt = p.sale_price ? roundPrice(p.regular_price) : null;

  const images = p.images.map((i) => i.src);

  return {
    title: p.name,
    description: p.description ? stripHtml(p.description) : (p.short_description ? stripHtml(p.short_description) : null),
    slug: p.slug || slugify(p.name),
    base_price: basePrice,
    compare_at_price: compareAt && compareAt > basePrice ? compareAt : null,
    brand_name: null,
    tags: p.tags.map((t) => t.name),
    product_type: p.categories[0]?.name ?? null,
    weight_grams: toGrams(p.weight, "kg"),
    seo_title: null,
    seo_description: null,
    platform_product_id: String(p.id),
    variants,
    imageUrls: images,
  };
}
