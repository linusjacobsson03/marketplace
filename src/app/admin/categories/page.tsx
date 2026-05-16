import { Card, CardContent } from "@/components/ui/card";
import { CategoryForm } from "./category-form";
import { CrossLinksPanel } from "./cross-links-panel";
import { DeleteCategoryButton } from "./delete-button";
import { createAdminClient } from "@/lib/supabase/server";

export const metadata = { title: "Admin · Kategorier" };

export default async function AdminCategoriesPage() {
  const admin = createAdminClient();
  const [{ data: cats }, { data: links }] = await Promise.all([
    admin.from("categories").select("*").order("sort_order"),
    admin.from("category_cross_links").select("source_id, target_id"),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Kategorier</h1>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Namn</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Förälder</th>
                  <th className="px-4 py-3 text-right">Sortering</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {(cats ?? []).map((c) => (
                  <tr key={c.id} className="border-t">
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3 font-mono text-xs">{c.slug}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {cats?.find((x) => x.id === c.parent_id)?.name ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-right">{c.sort_order}</td>
                    <td className="px-4 py-3 text-right">
                      <DeleteCategoryButton id={c.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <h2 className="text-base font-semibold">Ny kategori</h2>
            <CategoryForm categories={cats ?? []} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-6">
          <h2 className="mb-1 text-base font-semibold">Cross-links</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Länka samman kategorier som hör ihop men inte är parent/child. Visas som &quot;See also&quot;-chips på kategorisidan.
          </p>
          <CrossLinksPanel categories={cats ?? []} links={links ?? []} />
        </CardContent>
      </Card>
    </div>
  );
}
