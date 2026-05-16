"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";
import { slugify } from "@/lib/utils";

const variantSchema = z.object({
  size: z.string().nullable().optional(),
  color: z.string().nullable().optional(),
  color_hex: z.string().nullable().optional(),
  price: z.coerce.number().int().min(0),
  stock_qty: z.coerce.number().int().min(0),
  sku: z.string().min(1),
  barcode: z.string().nullable().optional(),
  wholesale_price: z.coerce.number().int().min(0).nullable().optional(),
  wholesale_min_qty: z.coerce.number().int().min(1).optional().default(1),
});

const productSchema = z.object({
  title: z.string().min(2),
  description: z.string().optional(),
  brand_id: z.string().optional().nullable(),
  category_id: z.string().optional().nullable(),
  base_price: z.coerce.number().int().min(0),
  compare_at_price: z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().int().min(0).nullable().optional()),
  cost_per_item: z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().int().min(0).nullable().optional()),
  tags: z.string().optional().default(""),
  product_type: z.preprocess((v) => String(v ?? "").trim() || null, z.string().nullable().optional()),
  status: z.enum(["draft", "active", "archived", "pending_review"]).default("draft"),
  variants: z.array(variantSchema).min(1),
  images: z.array(z.string().url()).optional().default([]),
  seo_title: z.preprocess((v) => String(v ?? "").trim(), z.string().max(60)).transform((s) => (s ? s : null)),
  seo_description: z.preprocess((v) => String(v ?? "").trim(), z.string().max(160)).transform((s) => (s ? s : null)),
  og_image_pick: z.string().optional().default(""),
  og_image_custom: z.string().optional().default(""),
  weight_grams: z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().int().min(0).nullable().optional()),
  country_of_origin: z.preprocess((v) => String(v ?? "").trim() || null, z.string().nullable().optional()),
  requires_shipping: z.preprocess((v) => v === "true" || v === true, z.boolean()).default(true),
  hs_code: z.preprocess((v) => String(v ?? "").trim() || null, z.string().nullable().optional()),
  package_length_cm: z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().nullable().optional()),
  package_width_cm: z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().nullable().optional()),
  package_height_cm: z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().nullable().optional()),
  tax_included: z.preprocess((v) => v === "true" || v === true, z.boolean()).default(false),
  tax_category: z.preprocess((v) => String(v ?? "").trim() || null, z.string().nullable().optional()),
});

export type SaveProductState = { error?: string };

export async function saveProductAction(_prev: SaveProductState, formData: FormData): Promise<SaveProductState> {
  const merchant = await getMerchantForUser();
  if (!merchant) return { error: "Du måste vara handlare" };

  let parsed;
  let categoryIds: string[] = [];
  try {
    const variants = JSON.parse(String(formData.get("variants") ?? "[]"));
    const images = JSON.parse(String(formData.get("images") ?? "[]"));
    categoryIds = JSON.parse(String(formData.get("category_ids") ?? "[]"));
    parsed = productSchema.parse({
      title: formData.get("title"),
      description: formData.get("description") || undefined,
      brand_id: formData.get("brand_id") || null,
      category_id: formData.get("category_id") || null,
      base_price: formData.get("base_price"),
      compare_at_price: formData.get("compare_at_price"),
      cost_per_item: formData.get("cost_per_item"),
      tags: formData.get("tags"),
      product_type: formData.get("product_type"),
      status: (formData.get("status") as string) || "draft",
      variants,
      images,
      seo_title: formData.get("seo_title"),
      seo_description: formData.get("seo_description"),
      og_image_pick: formData.get("og_image_pick"),
      og_image_custom: formData.get("og_image_custom"),
      weight_grams: formData.get("weight_grams"),
      country_of_origin: formData.get("country_of_origin"),
      requires_shipping: formData.get("requires_shipping"),
      hs_code: formData.get("hs_code"),
      package_length_cm: formData.get("package_length_cm"),
      package_width_cm: formData.get("package_width_cm"),
      package_height_cm: formData.get("package_height_cm"),
      tax_included: formData.get("tax_included"),
      tax_category: formData.get("tax_category"),
    });
  } catch (err) {
    return { error: err instanceof z.ZodError ? err.issues[0]?.message : "Ogiltig data" };
  }

  // Blockera direkt publicering — handlare kan aldrig sätta active direkt
  if (parsed.status === "active") {
    return { error: "Produkter måste granskas av Nordmark innan de publiceras." };
  }
  if (!merchant.approved && parsed.status === "pending_review") {
    return {
      error: "Din butik är inte godkänd av Nordmark än. Spara som utkast tills er profil blivit godkänd.",
    };
  }

  let og_image_url: string | null = null;
  const pick = parsed.og_image_pick ?? "";
  const custom = (parsed.og_image_custom ?? "").trim();
  if (pick === "CUSTOM") {
    if (custom) {
      const u = z.string().url().safeParse(custom);
      og_image_url = u.success ? custom : null;
    }
  } else if (pick && parsed.images.includes(pick)) {
    og_image_url = pick;
  }

  const supabase = await createClient();
  const productId = formData.get("productId") as string | null;

  let id = productId;

  const tagsArray = String(parsed.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean);
  const primaryCategoryId = categoryIds[0] ?? parsed.category_id ?? null;
  const sharedFields = {
    title: parsed.title,
    description: parsed.description ?? null,
    brand_id: parsed.brand_id || null,
    category_id: primaryCategoryId,
    base_price: parsed.base_price,
    compare_at_price: parsed.compare_at_price ?? null,
    cost_per_item: parsed.cost_per_item ?? null,
    tags: tagsArray,
    product_type: parsed.product_type ?? null,
    status: parsed.status,
    seo_title: parsed.seo_title,
    seo_description: parsed.seo_description,
    og_image_url,
    weight_grams: parsed.weight_grams ?? null,
    country_of_origin: parsed.country_of_origin ?? null,
    requires_shipping: parsed.requires_shipping,
    hs_code: parsed.hs_code ?? null,
    package_length_cm: parsed.package_length_cm ?? null,
    package_width_cm: parsed.package_width_cm ?? null,
    package_height_cm: parsed.package_height_cm ?? null,
    tax_included: parsed.tax_included,
    tax_category: parsed.tax_category ?? null,
  };

  if (!id) {
    const baseSlug = slugify(parsed.title);
    let slug = baseSlug;
    for (let i = 0; i < 5; i++) {
      const { data: existing } = await supabase.from("products").select("id").eq("slug", slug).maybeSingle();
      if (!existing) break;
      slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
    }
    const { data: created, error } = await supabase
      .from("products")
      .insert({ merchant_id: merchant.id, slug, review_note: null, ...sharedFields })
      .select("id")
      .single();
    if (error || !created) return { error: error?.message ?? "Kunde inte skapa produkt" };
    id = created.id;
  } else {
    const { error } = await supabase
      .from("products")
      .update({ review_note: null, ...sharedFields })
      .eq("id", id);
    if (error) return { error: error.message };
    await supabase.from("product_variants").delete().eq("product_id", id);
    await supabase.from("product_images").delete().eq("product_id", id);
  }

  const { error: vErr } = await supabase.from("product_variants").insert(
    parsed.variants.map((v) => ({
      product_id: id!,
      sku: v.sku,
      size: v.size || null,
      color: v.color || null,
      color_hex: v.color_hex || null,
      price: v.price,
      stock_qty: v.stock_qty,
      barcode: v.barcode || null,
      wholesale_price: v.wholesale_price && v.wholesale_price > 0 ? v.wholesale_price : null,
      wholesale_min_qty: v.wholesale_min_qty ?? 1,
    })),
  );
  if (vErr) return { error: vErr.message };

  // Sync product_categories junction table
  await supabase.from("product_categories").delete().eq("product_id", id!);
  if (categoryIds.length > 0) {
    await supabase.from("product_categories").insert(
      categoryIds.map((cid) => ({ product_id: id!, category_id: cid })),
    );
  }

  if (parsed.images.length > 0) {
    await supabase.from("product_images").insert(
      parsed.images.map((url, idx) => ({
        product_id: id!,
        url,
        sort_order: idx,
      })),
    );
  }

  // Generate image embedding for visual search (best-effort, non-blocking)
  const firstImage = parsed.images[0];
  if (firstImage && process.env.HF_TOKEN) {
    const { getImageEmbeddingFromUrl, formatPgVector } = await import("@/lib/embeddings");
    Promise.race([
      getImageEmbeddingFromUrl(firstImage),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000)),
    ])
      .then((embedding) => {
        if (embedding) {
          supabase
            .from("products")
            .update({ image_embedding: formatPgVector(embedding) })
            .eq("id", id!)
            .then(() => {});
        }
      })
      .catch(() => {});
  }

  const { data: slugRow } = await supabase.from("products").select("slug").eq("id", id!).maybeSingle();
  if (slugRow?.slug) revalidatePath(`/p/${slugRow.slug}`);
  revalidatePath("/business/products");
  redirect("/business/products");
}

// =============================================================================
// Bulk CSV import
// =============================================================================

function parseCSV(text: string): Record<string, string>[] {
  const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter((l) => l.trim());
  if (lines.length < 2) return [];
  function splitLine(line: string): string[] {
    const fields: string[] = [];
    let cur = "";
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (ch === "," && !inQ) { fields.push(cur.trim()); cur = ""; }
      else cur += ch;
    }
    fields.push(cur.trim());
    return fields;
  }
  // Keep digits so "Option1 Name" → "option1name" (not "optionname")
  const headers = splitLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9_]/g, ""));
  return lines.slice(1).map((line) => {
    const vals = splitLine(line);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = (vals[i] ?? "").trim(); });
    return row;
  }).filter((row) => Object.values(row).some((v) => v !== ""));
}

function isShopifyCSV(firstRow: Record<string, string>): boolean {
  return "handle" in firstRow && ("bodyhtml" in firstRow || "variantprice" in firstRow);
}

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, " ")
    .trim();
}

function toGrams(value: string, unit: string): number | null {
  const n = parseFloat(value);
  if (isNaN(n) || n <= 0) return null;
  switch (unit.toLowerCase()) {
    case "kg": return Math.round(n * 1000);
    case "lb": return Math.round(n * 453.592);
    case "oz": return Math.round(n * 28.3495);
    default: return Math.round(n); // "g" or missing → already grams
  }
}

function resolveShopifyVariantOption(
  row: Record<string, string>,
  targetNames: string[],
  _otherOptionValue?: string,
): string | null {
  for (let i = 1; i <= 3; i++) {
    const name = (row[`option${i}name`] ?? "").toLowerCase();
    if (targetNames.some((n) => name.includes(n))) {
      const val = (row[`option${i}value`] ?? "").trim();
      return val || null;
    }
  }
  return null;
}

export type ImportResult = { created: number; skipped: number; errors: string[] };

export async function importProductsCsvAction(formData: FormData): Promise<ImportResult> {
  const merchant = await getMerchantForUser();
  if (!merchant) return { created: 0, skipped: 0, errors: ["Inte inloggad"] };

  const file = formData.get("file");
  if (!(file instanceof File)) return { created: 0, skipped: 0, errors: ["Ingen fil vald"] };
  if (file.size > 10 * 1024 * 1024) return { created: 0, skipped: 0, errors: ["Filen får vara max 10 MB"] };

  const text = await file.text();
  const rows = parseCSV(text);
  if (rows.length === 0) return { created: 0, skipped: 0, errors: ["Filen är tom eller har fel format"] };

  const supabase = await createClient();
  const { data: cats } = await supabase.from("categories").select("id, slug");
  const { data: brands } = await supabase.from("brands").select("id, slug, name");
  const catBySlug = new Map((cats ?? []).map((c) => [c.slug, c.id]));
  const brandBySlug = new Map((brands ?? []).map((b) => [b.slug, b.id]));
  const brandByName = new Map((brands ?? []).map((b) => [b.name.toLowerCase(), b.id]));

  if (isShopifyCSV(rows[0])) {
    return importShopify(rows, merchant, supabase, catBySlug, brandBySlug, brandByName);
  }

  // ── Native format ──────────────────────────────────────────────────────────
  const groups: { title: string; rows: ReturnType<typeof parseCSV> }[] = [];
  for (const row of rows) {
    const title = row.title?.trim();
    if (!title) continue;
    const last = groups[groups.length - 1];
    if (last && last.title === title) last.rows.push(row);
    else groups.push({ title, rows: [row] });
  }

  let created = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const group of groups) {
    const first = group.rows[0];
    const title = group.title;
    const rawPrice = parseInt(first.price ?? first.base_price ?? "0");
    if (!rawPrice || rawPrice < 1) {
      errors.push(`"${title}": saknar giltigt pris`);
      skipped++;
      continue;
    }

    const catSlug = (first.category ?? first.category_slug ?? "").trim();
    const brandSlug = (first.brand ?? first.brand_slug ?? "").trim();
    const category_id = catSlug ? (catBySlug.get(catSlug) ?? null) : null;
    const brand_id = brandSlug ? (brandBySlug.get(brandSlug) ?? null) : null;
    if (catSlug && !category_id) {
      errors.push(`"${title}": okänd kategori "${catSlug}"`);
      skipped++;
      continue;
    }

    const baseSlug = slugify(title);
    let slug = baseSlug;
    for (let i = 0; i < 5; i++) {
      const { data: ex } = await supabase.from("products").select("id").eq("slug", slug).maybeSingle();
      if (!ex) break;
      slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
    }

    const { data: product, error: prodErr } = await supabase
      .from("products")
      .insert({
        merchant_id: merchant.id,
        title,
        description: first.description?.trim() || null,
        category_id,
        brand_id,
        base_price: rawPrice,
        status: "draft",
        slug,
        review_note: null,
      })
      .select("id")
      .single();

    if (prodErr || !product) {
      errors.push(`"${title}": ${prodErr?.message ?? "kunde inte skapa"}`);
      skipped++;
      continue;
    }

    const variants = group.rows.map((row, idx) => ({
      product_id: product.id,
      sku: row.sku?.trim() || `${product.id.slice(0, 6)}-${idx}`,
      size: row.size?.trim() || null,
      color: row.color?.trim() || null,
      color_hex: row.color_hex?.trim() || null,
      price: parseInt(row.price ?? String(rawPrice)) || rawPrice,
      stock_qty: parseInt(row.stock ?? row.stock_qty ?? "0") || 0,
    }));

    const { error: vErr } = await supabase.from("product_variants").insert(variants);
    if (vErr) {
      errors.push(`"${title}" varianter: ${vErr.message}`);
      await supabase.from("products").delete().eq("id", product.id);
      skipped++;
      continue;
    }

    created++;
  }

  revalidatePath("/business/products");
  return { created, skipped, errors };
}

// ── Shopify CSV import ────────────────────────────────────────────────────────

async function importShopify(
  rows: Record<string, string>[],
  merchant: { id: string; approved: boolean },
  supabase: Awaited<ReturnType<typeof createClient>>,
  catBySlug: Map<string, string>,
  brandBySlug: Map<string, string>,
  brandByName: Map<string, string>,
): Promise<ImportResult> {
  // Group rows by Handle (Shopify groups all variants of one product under same Handle)
  const handleOrder: string[] = [];
  const byHandle = new Map<string, Record<string, string>[]>();
  for (const row of rows) {
    const handle = row.handle?.trim();
    if (!handle) continue;
    if (!byHandle.has(handle)) { byHandle.set(handle, []); handleOrder.push(handle); }
    byHandle.get(handle)!.push(row);
  }

  let created = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const handle of handleOrder) {
    const group = byHandle.get(handle)!;

    // Title: first row that has a non-empty title
    const titleRow = group.find((r) => r.title?.trim());
    const title = titleRow?.title?.trim() ?? handle;

    // Description: strip HTML from Body (HTML)
    const rawBody = titleRow?.bodyhtml ?? titleRow?.body ?? "";
    const description = rawBody ? stripHtml(rawBody) : null;

    // Tags
    const tagsRaw = titleRow?.tags ?? "";
    const tags = tagsRaw ? tagsRaw.split(",").map((t) => t.trim()).filter(Boolean) : [];

    // Product type
    const product_type = titleRow?.type?.trim() || null;

    // SEO
    const seo_title = titleRow?.seotitle?.trim() || null;
    const seo_description = titleRow?.seodescription?.trim() || null;

    // Brand/Vendor — match by name or create
    const vendorRaw = (titleRow?.vendor ?? "").trim();
    let brand_id: string | null = null;
    if (vendorRaw) {
      brand_id = brandBySlug.get(slugify(vendorRaw)) ?? brandByName.get(vendorRaw.toLowerCase()) ?? null;
      if (!brand_id) {
        const vendorSlug = slugify(vendorRaw);
        const { data: nb } = await supabase.from("brands").insert({ name: vendorRaw, slug: vendorSlug }).select("id").maybeSingle();
        if (nb) {
          brand_id = nb.id;
          brandBySlug.set(vendorSlug, nb.id);
          brandByName.set(vendorRaw.toLowerCase(), nb.id);
        }
      }
    }

    // Category — try matching Type or Product Category to a slug
    const typeSlug = slugify(product_type ?? "");
    const googleCatSlug = slugify((titleRow?.productcategory ?? "").split(">").pop()?.trim() ?? "");
    const category_id = catBySlug.get(typeSlug) ?? catBySlug.get(googleCatSlug) ?? null;

    // Images — all distinct imagesrc values in the group
    const images = [...new Set(group.map((r) => r.imagesrc?.trim()).filter(Boolean))] as string[];

    // Variants — rows where variantprice is set
    const variantRows = group.filter((r) => r.variantprice?.trim());
    if (variantRows.length === 0) {
      errors.push(`"${title}": inga varianter med pris hittades`);
      skipped++;
      continue;
    }

    const rawPrice = Math.round(parseFloat(variantRows[0].variantprice));
    if (!rawPrice || rawPrice < 1) {
      errors.push(`"${title}": ogiltigt pris "${variantRows[0].variantprice}"`);
      skipped++;
      continue;
    }

    // Slug — prefer Shopify handle (already URL-safe), deduplicate if needed
    let slug = handle;
    const { data: existing } = await supabase.from("products").select("id").eq("slug", slug).maybeSingle();
    if (existing) slug = `${handle}-${Math.random().toString(36).slice(2, 6)}`;

    const weightRow = variantRows[0];
    const weight_grams = toGrams(weightRow.variantgrams ?? "", weightRow.variantweightunit ?? "g");
    const compare_at_price = variantRows[0].variantcompareatprice?.trim()
      ? Math.round(parseFloat(variantRows[0].variantcompareatprice))
      : null;

    const { data: product, error: prodErr } = await supabase
      .from("products")
      .insert({
        merchant_id: merchant.id,
        title,
        description,
        category_id,
        brand_id,
        base_price: rawPrice,
        compare_at_price: compare_at_price && compare_at_price > rawPrice ? compare_at_price : null,
        tags,
        product_type,
        seo_title,
        seo_description,
        weight_grams,
        status: "draft",
        slug,
        review_note: null,
      })
      .select("id")
      .single();

    if (prodErr || !product) {
      errors.push(`"${title}": ${prodErr?.message ?? "kunde inte skapa"}`);
      skipped++;
      continue;
    }

    // Variants
    const variants = variantRows.map((row, idx) => {
      const price = Math.round(parseFloat(row.variantprice)) || rawPrice;
      const size = resolveShopifyVariantOption(row, ["size", "storlek", "størrelse", "größe"]);
      const color = resolveShopifyVariantOption(row, ["color", "colour", "färg", "farve", "farbe"]);
      // Fallback: if no named size/color, treat option1 as size, option2 as color
      const opt1 = row.option1value?.trim() || null;
      const opt2 = row.option2value?.trim() || null;
      return {
        product_id: product.id,
        sku: row.variantsku?.trim() || `${product.id.slice(0, 6)}-${idx}`,
        size: size ?? (opt1 && opt1 !== "Default Title" ? opt1 : null),
        color: color ?? (opt2 && opt2 !== "Default Title" ? opt2 : null),
        color_hex: null,
        price,
        stock_qty: parseInt(row.variantinventoryqty ?? "0") || 0,
        barcode: row.variantbarcode?.trim() || null,
      };
    });

    const { error: vErr } = await supabase.from("product_variants").insert(variants);
    if (vErr) {
      errors.push(`"${title}" varianter: ${vErr.message}`);
      await supabase.from("products").delete().eq("id", product.id);
      skipped++;
      continue;
    }

    // Images
    if (images.length > 0) {
      await supabase.from("product_images").insert(
        images.map((url, i) => ({ product_id: product.id, url, sort_order: i })),
      );
    }

    created++;
  }

  revalidatePath("/business/products");
  return { created, skipped, errors };
}

export async function deleteProductAction(productId: string) {
  const merchant = await getMerchantForUser();
  if (!merchant) return;
  const supabase = await createClient();
  await supabase.from("products").delete().eq("id", productId).eq("merchant_id", merchant.id);
  revalidatePath("/business/products");
}

export async function uploadProductImage(formData: FormData): Promise<{ url?: string; error?: string }> {
  const merchant = await getMerchantForUser();
  if (!merchant) return { error: "Inte inloggad" };

  const file = formData.get("file");
  if (!(file instanceof File)) return { error: "Ingen fil" };
  if (!file.type.startsWith("image/")) return { error: "Endast bilder tillåts" };
  if (file.size > 8 * 1024 * 1024) return { error: "Max 8 MB" };

  const admin = createAdminClient();
  const ext = file.name.split(".").pop() ?? "jpg";
  const path = `${merchant.id}/${crypto.randomUUID()}.${ext}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  const { error } = await admin.storage
    .from("product-images")
    .upload(path, buffer, { contentType: file.type, upsert: false });
  if (error) return { error: error.message };

  const { data } = admin.storage.from("product-images").getPublicUrl(path);
  return { url: data.publicUrl };
}
