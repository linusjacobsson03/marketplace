import { notFound } from "next/navigation";
import { ProductFilters } from "@/components/product/product-filters";
import { ProductGrid } from "@/components/product/product-grid";
import { SortDropdown } from "@/components/product/sort-dropdown";
import { Pagination } from "@/components/product/pagination";
import { getBrandBySlug } from "@/lib/queries/catalog";
import { listProducts, type ProductFilter } from "@/lib/queries/products";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const brand = await getBrandBySlug(slug);
  return { title: brand ? brand.name : "Märke" };
}

export default async function BrandPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const brand = await getBrandBySlug(slug);
  if (!brand) notFound();

  const filter: ProductFilter = {
    brandSlug: slug,
    page: Number(sp.page ?? 1),
    sort: (sp.sort as ProductFilter["sort"]) ?? "newest",
    minPrice: sp.minPrice ? Number(sp.minPrice) : undefined,
    maxPrice: sp.maxPrice ? Number(sp.maxPrice) : undefined,
    sizes: typeof sp.size === "string" ? sp.size.split(",").filter(Boolean) : undefined,
    colors: typeof sp.color === "string" ? sp.color.split(",").filter(Boolean) : undefined,
  };

  const { items, total } = await listProducts(filter);

  return (
    <div className="container py-10">
      <header className="mb-8">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Märke</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight md:text-4xl">{brand.name}</h1>
        {brand.description ? <p className="mt-3 max-w-2xl text-sm text-muted-foreground">{brand.description}</p> : null}
      </header>

      <div className="flex gap-8">
        <ProductFilters total={total} />
        <div className="flex-1">
          <div className="mb-6 flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground hidden lg:block">{total} produkter</p>
            <div className="ml-auto">
              <SortDropdown />
            </div>
          </div>
          <ProductGrid products={items} />
          <Pagination total={total} />
        </div>
      </div>
    </div>
  );
}
