import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { ProductFilters } from "@/components/product/product-filters";
import { ProductGrid } from "@/components/product/product-grid";
import { SortDropdown } from "@/components/product/sort-dropdown";
import { Pagination } from "@/components/product/pagination";
import { getBrands, getCategoryTree, getAncestry } from "@/lib/queries/catalog";
import { listProducts, type ProductFilter } from "@/lib/queries/products";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tree = await getCategoryTree();
  const cat = tree.bySlug.get(slug);
  return { title: cat ? `${cat.name}` : "Kategori" };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const tree = await getCategoryTree();
  const category = tree.bySlug.get(slug);
  if (!category) notFound();

  const ancestry = getAncestry(tree, category.id);
  const children = tree.byParent.get(category.id) ?? [];
  const grandchildren = new Map<string, typeof children>();
  for (const child of children) {
    grandchildren.set(child.id, tree.byParent.get(child.id) ?? []);
  }
  const related = tree.crossLinks.get(category.id) ?? [];

  const filter: ProductFilter = {
    categorySlug: slug,
    page: Number(sp.page ?? 1),
    sort: (sp.sort as ProductFilter["sort"]) ?? "newest",
    minPrice: sp.minPrice ? Number(sp.minPrice) : undefined,
    maxPrice: sp.maxPrice ? Number(sp.maxPrice) : undefined,
    sizes: typeof sp.size === "string" ? sp.size.split(",").filter(Boolean) : undefined,
    colors: typeof sp.color === "string" ? sp.color.split(",").filter(Boolean) : undefined,
    brandSlug: typeof sp.brand === "string" ? sp.brand.split(",")[0] : undefined,
  };

  const [{ items, total }, brands] = await Promise.all([listProducts(filter), getBrands()]);

  return (
    <div className="container py-8 md:py-10">
      <nav className="mb-4 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Hem
        </Link>
        {ancestry.map((c) => (
          <span key={c.id} className="flex items-center gap-1">
            <ChevronRight className="h-3 w-3" />
            <Link
              href={`/c/${c.slug}`}
              className={c.id === category.id ? "font-medium text-foreground" : "hover:text-foreground"}
            >
              {c.name}
            </Link>
          </span>
        ))}
      </nav>

      <header className="mb-6">
        <h1 className="font-display text-3xl font-semibold tracking-tight md:text-5xl">{category.name}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {total} {total === 1 ? "produkt" : "produkter"} {ancestry.length > 1 ? `• ${ancestry[0].name}` : ""}
        </p>
      </header>

      {children.length > 0 ? (
        <section className="mb-10">
          {category.parent_id === null ? (
            <div className="grid grid-cols-1 gap-x-12 gap-y-6 rounded-2xl border bg-muted/30 p-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {children.map((child) => {
                const subs = grandchildren.get(child.id) ?? [];
                return (
                  <div key={child.id}>
                    <Link
                      href={`/c/${child.slug}`}
                      className="font-display text-base font-semibold tracking-tight hover:underline"
                    >
                      {child.name}
                    </Link>
                    {subs.length > 0 ? (
                      <ul className="mt-2 space-y-1.5">
                        {subs.map((s) => (
                          <li key={s.id}>
                            <Link
                              href={`/c/${s.slug}`}
                              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                            >
                              {s.name}
                            </Link>
                          </li>
                        ))}
                        <li>
                          <Link
                            href={`/c/${child.slug}`}
                            className="text-sm font-medium text-foreground underline-offset-4 hover:underline"
                          >
                            Se allt
                          </Link>
                        </li>
                      </ul>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {children.map((child) => (
                <Link
                  key={child.id}
                  href={`/c/${child.slug}`}
                  className="rounded-full border bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-foreground hover:text-background"
                >
                  {child.name}
                </Link>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {related.length > 0 ? (
        <section className="mb-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            See also
          </p>
          <div className="flex flex-wrap gap-2">
            {related.map((cat) => (
              <Link
                key={cat.id}
                href={`/c/${cat.slug}`}
                className="rounded-full border bg-background px-4 py-1.5 text-sm font-medium transition-colors hover:bg-foreground hover:text-background"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {category.parent_id === null && children.length > 0 ? (
        <section className="mb-10">
          <h2 className="mb-4 font-display text-xl font-semibold tracking-tight">Shoppa per avdelning</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
            {children.slice(0, 5).map((child) => (
              <Link
                key={child.id}
                href={`/c/${child.slug}`}
                className="group relative aspect-[3/4] overflow-hidden rounded-xl bg-muted"
              >
                {child.image_url ? (
                  <Image
                    src={child.image_url}
                    alt={child.name}
                    fill
                    sizes="(max-width: 768px) 50vw, 20vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-muted to-muted/50" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <p className="font-display text-lg font-semibold text-white">{child.name}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <div className="flex gap-8">
        <ProductFilters brands={brands} total={total} />
        <div className="flex-1">
          <div className="mb-6 flex items-center justify-between gap-3">
            <p className="hidden text-sm text-muted-foreground lg:block">{total} produkter</p>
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
