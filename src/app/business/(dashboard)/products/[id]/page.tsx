import { notFound } from "next/navigation";
import { ProductForm } from "../product-form";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";

export const metadata = { title: "Redigera produkt" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const merchant = await getMerchantForUser();
  if (!merchant) notFound();
  const supabase = await createClient();

  const [{ data: product }, { data: cats }, { data: brands }, { data: productCats }] = await Promise.all([
    supabase
      .from("products")
      .select(
        `id, title, description, brand_id, category_id, base_price, compare_at_price,
         cost_per_item, tags, product_type, status, review_note,
         seo_title, seo_description, og_image_url,
         weight_grams, country_of_origin, requires_shipping, hs_code,
         package_length_cm, package_width_cm, package_height_cm,
         tax_included, tax_category,
         product_variants(size, color, color_hex, price, stock_qty, sku, barcode),
         product_images(url, sort_order)`,
      )
      .eq("id", id)
      .eq("merchant_id", merchant.id)
      .maybeSingle(),
    supabase.from("categories").select("id, name, slug, parent_id").order("sort_order"),
    supabase.from("brands").select("id, name, slug").order("name"),
    supabase.from("product_categories").select("category_id").eq("product_id", id),
  ]);

  if (!product) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Redigera produkt</h1>
      </header>
      {product.review_note ? (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm">
          <p className="font-semibold text-destructive">Produkten avslogs av Nordmark</p>
          <p className="mt-1 text-muted-foreground">{product.review_note}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            Rätta till det som behövs och skicka in igen för granskning.
          </p>
        </div>
      ) : null}
      <ProductForm
        categories={cats ?? []}
        brands={brands ?? []}
        merchantApproved={merchant.approved}
        initial={{
          id: product.id,
          title: product.title,
          description: product.description ?? null,
          brand_id: product.brand_id ?? null,
          category_id: product.category_id ?? null,
          category_ids: (productCats ?? []).map((r) => r.category_id),
          base_price: product.base_price,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          compare_at_price: (product as any).compare_at_price ?? null,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          cost_per_item: (product as any).cost_per_item ?? null,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          tags: (product as any).tags ?? [],
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          product_type: (product as any).product_type ?? null,
          status: product.status as "draft" | "active" | "archived" | "pending_review",
          variants: (product.product_variants ?? []).map((v) => ({
            size: v.size ?? "",
            color: v.color ?? "",
            color_hex: v.color_hex ?? "#000000",
            price: v.price ?? 0,
            stock_qty: v.stock_qty ?? 0,
            sku: v.sku,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            barcode: (v as any).barcode ?? "",
          })),
          images: (product.product_images ?? [])
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((i) => i.url),
          seo_title: product.seo_title,
          seo_description: product.seo_description,
          og_image_url: product.og_image_url,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          weight_grams: (product as any).weight_grams ?? null,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          country_of_origin: (product as any).country_of_origin ?? null,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          requires_shipping: (product as any).requires_shipping ?? true,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          hs_code: (product as any).hs_code ?? null,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          package_length_cm: (product as any).package_length_cm ?? null,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          package_width_cm: (product as any).package_width_cm ?? null,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          package_height_cm: (product as any).package_height_cm ?? null,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          tax_included: (product as any).tax_included ?? false,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          tax_category: (product as any).tax_category ?? null,
        }}
      />
    </div>
  );
}
