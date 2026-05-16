import { ProductForm } from "../product-form";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";

export const metadata = { title: "Ny produkt" };

export default async function NewProductPage() {
  const supabase = await createClient();
  const merchant = await getMerchantForUser();
  if (!merchant) return null;
  const [{ data: cats }, { data: brands }] = await Promise.all([
    supabase.from("categories").select("id, name, slug, parent_id").order("sort_order"),
    supabase.from("brands").select("id, name, slug").order("name"),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Ny produkt</h1>
        <p className="mt-1 text-sm text-muted-foreground">Lägg till en ny produkt med varianter och bilder.</p>
      </header>
      <ProductForm
        categories={cats ?? []}
        brands={brands ?? []}
        merchantApproved={merchant.approved}
      />
    </div>
  );
}
