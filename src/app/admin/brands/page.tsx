import { Card, CardContent } from "@/components/ui/card";
import { BrandForm } from "./brand-form";
import { DeleteBrandButton } from "./delete-button";
import { createAdminClient } from "@/lib/supabase/server";

export const metadata = { title: "Admin · Märken" };

export default async function AdminBrandsPage() {
  const admin = createAdminClient();
  const { data: brands } = await admin.from("brands").select("*").order("name");
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Märken</h1>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Namn</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {(brands ?? []).map((b) => (
                  <tr key={b.id} className="border-t">
                    <td className="px-4 py-3 font-medium">{b.name}</td>
                    <td className="px-4 py-3 font-mono text-xs">{b.slug}</td>
                    <td className="px-4 py-3 text-right">
                      <DeleteBrandButton id={b.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <h2 className="text-base font-semibold">Nytt märke</h2>
            <BrandForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
