import { ProductCard } from "./product-card";
import type { ProductCardData } from "@/lib/queries/products";
import { getProfile, isWholesaleApproved } from "@/lib/auth";

export async function ProductGrid({ products }: { products: ProductCardData[] }) {
  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
        <p className="text-base font-medium">Inga produkter hittades</p>
        <p className="text-sm text-muted-foreground">Justera filtren och försök igen.</p>
      </div>
    );
  }
  const profile = await getProfile();
  const wholesale = isWholesaleApproved(profile);
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} wholesaleApproved={wholesale} />
      ))}
    </div>
  );
}
