import { createClient } from "@/lib/supabase/server";

export type ProductCardData = {
  id: string;
  slug: string;
  title: string;
  base_price: number;
  currency: string;
  brand?: { name: string; slug: string } | null;
  merchant?: { store_name: string; slug: string; wholesale_enabled: boolean } | null;
  images: { url: string; alt_text: string | null }[];
  variants: {
    id: string;
    size: string | null;
    color: string | null;
    color_hex: string | null;
    price: number;
    stock_qty: number;
    wholesale_price: number | null;
    wholesale_min_qty: number;
  }[];
};

export type ProductFilter = {
  categorySlug?: string;
  brandSlug?: string;
  merchantSlug?: string;
  query?: string;
  minPrice?: number;
  maxPrice?: number;
  sizes?: string[];
  colors?: string[];
  sort?: "popular" | "newest" | "price_asc" | "price_desc";
  page?: number;
  perPage?: number;
};

const DEFAULT_PER_PAGE = 24;

export async function listProducts(filter: ProductFilter = {}): Promise<{ items: ProductCardData[]; total: number }> {
  const supabase = await createClient();
  const page = Math.max(1, filter.page ?? 1);
  const perPage = filter.perPage ?? DEFAULT_PER_PAGE;
  const from = (page - 1) * perPage;
  const to = from + perPage - 1;

  let query = supabase
    .from("products")
    .select(
      `id, slug, title, base_price, currency,
       brand:brands(name, slug),
       merchant:merchants!inner(store_name, slug, approved, wholesale_enabled),
       product_images(url, alt_text, sort_order, variant_id),
       product_variants(id, size, color, color_hex, price, stock_qty, wholesale_price, wholesale_min_qty)`,
      { count: "exact" },
    )
    .eq("status", "active")
    .eq("merchant.approved", true);

  if (filter.categorySlug) {
    const { data: cat } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", filter.categorySlug)
      .maybeSingle();
    if (cat) {
      const { data: allCats } = await supabase.from("categories").select("id, parent_id");
      const byParent = new Map<string | null, string[]>();
      for (const c of allCats ?? []) {
        const arr = byParent.get(c.parent_id) ?? [];
        arr.push(c.id);
        byParent.set(c.parent_id, arr);
      }
      const ids = [cat.id];
      const queue = [cat.id];
      while (queue.length) {
        const id = queue.shift()!;
        const children = byParent.get(id) ?? [];
        for (const cid of children) {
          ids.push(cid);
          queue.push(cid);
        }
      }
      // Filter via junction table so multi-category products appear in all their categories
      const { data: junctionRows } = await supabase
        .from("product_categories")
        .select("product_id")
        .in("category_id", ids);
      const matchingIds = [...new Set((junctionRows ?? []).map((r) => r.product_id))];
      if (matchingIds.length === 0) {
        return { items: [], total: 0 };
      }
      query = query.in("id", matchingIds);
    }
  }
  if (filter.brandSlug) {
    const { data: brand } = await supabase.from("brands").select("id").eq("slug", filter.brandSlug).maybeSingle();
    if (brand) query = query.eq("brand_id", brand.id);
  }
  if (filter.merchantSlug) {
    const { data: m } = await supabase
      .from("merchants")
      .select("id")
      .eq("slug", filter.merchantSlug)
      .maybeSingle();
    if (m) query = query.eq("merchant_id", m.id);
  }
  if (filter.query) {
    query = query.ilike("search_text", `%${filter.query}%`);
  }
  if (filter.minPrice != null) query = query.gte("base_price", filter.minPrice);
  if (filter.maxPrice != null) query = query.lte("base_price", filter.maxPrice);

  switch (filter.sort) {
    case "newest":
      query = query.order("created_at", { ascending: false });
      break;
    case "price_asc":
      query = query.order("base_price", { ascending: true });
      break;
    case "price_desc":
      query = query.order("base_price", { ascending: false });
      break;
    default:
      query = query.order("created_at", { ascending: false });
  }

  const { data, count } = await query.range(from, to);

  const items: ProductCardData[] = (data ?? []).map((row) => {
    const r = row as unknown as {
      id: string;
      slug: string;
      title: string;
      base_price: number;
      currency: string;
      brand: { name: string; slug: string } | null;
      merchant: { store_name: string; slug: string; wholesale_enabled: boolean } | null;
      product_images: { url: string; alt_text: string | null; sort_order: number; variant_id: string | null }[];
      product_variants: {
        id: string;
        size: string | null;
        color: string | null;
        color_hex: string | null;
        price: number;
        stock_qty: number;
        wholesale_price: number | null;
        wholesale_min_qty: number;
      }[];
    };
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      base_price: r.base_price,
      currency: r.currency,
      brand: r.brand,
      merchant: r.merchant,
      images: (r.product_images ?? [])
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((i) => ({ url: i.url, alt_text: i.alt_text })),
      variants: r.product_variants ?? [],
    };
  });

  let filtered = items;
  if (filter.sizes?.length) {
    filtered = filtered.filter((p) => p.variants.some((v) => v.size && filter.sizes!.includes(v.size)));
  }
  if (filter.colors?.length) {
    filtered = filtered.filter((p) => p.variants.some((v) => v.color && filter.colors!.includes(v.color)));
  }

  return { items: filtered, total: count ?? filtered.length };
}

export async function getProductBySlug(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select(
      `id, slug, title, description, base_price, currency, status,
       seo_title, seo_description, og_image_url,
       brand:brands(id, name, slug),
       category:categories(id, name, slug),
       merchant:merchants(id, store_name, slug, description, logo_url, banner_url, approved, wholesale_enabled, wholesale_min_order, wholesale_notes),
       product_images(id, url, alt_text, sort_order, variant_id),
       product_variants(id, sku, size, color, color_hex, price, stock_qty, wholesale_price, wholesale_min_qty)`,
    )
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();
  return data as
    | (null
        | {
            id: string;
            slug: string;
            title: string;
            description: string | null;
            base_price: number;
            currency: string;
            status: string;
            seo_title: string | null;
            seo_description: string | null;
            og_image_url: string | null;
            brand: { id: string; name: string; slug: string } | null;
            category: { id: string; name: string; slug: string } | null;
            merchant: {
              id: string;
              store_name: string;
              slug: string;
              description: string | null;
              logo_url: string | null;
              banner_url: string | null;
              approved: boolean;
              wholesale_enabled: boolean;
              wholesale_min_order: number;
              wholesale_notes: string | null;
            } | null;
            product_images: { id: string; url: string; alt_text: string | null; sort_order: number; variant_id: string | null }[];
            product_variants: {
              id: string;
              sku: string;
              size: string | null;
              color: string | null;
              color_hex: string | null;
              price: number;
              stock_qty: number;
              wholesale_price: number | null;
              wholesale_min_qty: number;
            }[];
          })
    | null;
}

export async function getFeaturedProducts(limit = 8) {
  const { items } = await listProducts({ sort: "newest", perPage: limit });
  return items;
}
