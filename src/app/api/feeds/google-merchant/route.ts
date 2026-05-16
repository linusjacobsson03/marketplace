import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

function esc(str: string | null | undefined): string {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function GET() {
  const admin = createAdminClient();

  const { data: products } = await admin
    .from("products")
    .select(
      `id, slug, title, description, base_price, currency,
       brand:brands(name),
       product_images(url, sort_order),
       product_variants(price, stock_qty, barcode, sku)`,
    )
    .eq("status", "active")
    .limit(10000);

  const items = (products ?? [])
    .map((p) => {
      const sortedImages = [...(p.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
      const imageUrl = sortedImages[0]?.url ?? "";
      if (!imageUrl) return null;

      const variants = (p.product_variants ?? []) as Array<{ price: number; stock_qty: number; barcode: string | null; sku: string }>;
      const inStock = variants.some((v) => v.stock_qty > 0);
      const price = variants.length > 0 ? Math.min(...variants.map((v) => v.price)) : p.base_price;
      const brand = (p.brand as unknown as { name: string } | null)?.name ?? "";
      const gtin = variants.find((v) => v.barcode)?.barcode ?? "";
      const mpn = variants.find((v) => v.sku)?.sku ?? "";

      const currency = (p.currency ?? "SEK").toUpperCase();
      const priceStr = `${price}.00 ${currency}`;
      const availability = inStock ? "in_stock" : "out_of_stock";

      return `    <item>
      <g:id>${esc(p.id)}</g:id>
      <g:title>${esc(p.title)}</g:title>
      <g:description>${esc(p.description ?? p.title)}</g:description>
      <g:link>${base}/p/${esc(p.slug)}</g:link>
      <g:image_link>${esc(imageUrl)}</g:image_link>
      <g:price>${esc(priceStr)}</g:price>
      <g:availability>${availability}</g:availability>
      <g:condition>new</g:condition>${brand ? `\n      <g:brand>${esc(brand)}</g:brand>` : ""}${gtin ? `\n      <g:gtin>${esc(gtin)}</g:gtin>` : ""}${mpn ? `\n      <g:mpn>${esc(mpn)}</g:mpn>` : ""}
    </item>`;
    })
    .filter(Boolean)
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Nordmark</title>
    <link>${base}</link>
    <description>Nordmark — Mode och stil från nordiska handlare</description>
${items}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
