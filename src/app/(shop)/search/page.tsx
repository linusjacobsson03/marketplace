import { ProductGrid } from "@/components/product/product-grid";
import { Pagination } from "@/components/product/pagination";
import { SortDropdown } from "@/components/product/sort-dropdown";
import { listProducts, type ProductFilter } from "@/lib/queries/products";

export const metadata = { title: "Sök" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const filter: ProductFilter = {
    query: q,
    page: Number(sp.page ?? 1),
    sort: (sp.sort as ProductFilter["sort"]) ?? "newest",
  };
  const { items, total } = q ? await listProducts(filter) : { items: [], total: 0 };

  return (
    <div className="container py-10">
      <header className="mb-8">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Sökresultat</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight md:text-4xl">
          {q ? `"${q}"` : "Sök efter produkter"}
        </h1>
        {q ? (
          <p className="mt-2 text-sm text-muted-foreground">
            {total} {total === 1 ? "träff" : "träffar"}
          </p>
        ) : null}
      </header>

      {q ? (
        <>
          <div className="mb-6 flex justify-end">
            <SortDropdown />
          </div>
          <ProductGrid products={items} />
          <Pagination total={total} />
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Skriv något i sökfältet ovan för att hitta produkter.</p>
      )}
    </div>
  );
}
