import Link from "next/link";
import { ArrowRight, Package } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata = { title: "Mitt konto" };

export default async function AccountHomePage() {
  const profile = await getProfile();
  if (!profile) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: orders } = await supabase
    .from("orders")
    .select("id, total, currency, status, created_at, merchant:merchants(store_name, slug)")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false })
    .limit(3);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Hej {profile.full_name ?? ""}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Här är en översikt av ditt konto.</p>
      </header>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Senaste ordrar</h2>
            <Link href="/account/orders" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
              Se alla <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {orders && orders.length > 0 ? (
            <ul className="mt-4 divide-y rounded-md border">
              {orders.map((o) => {
                const merchantList = (o.merchant ?? []) as unknown as Array<{ store_name: string; slug: string }>;
                const merchant = Array.isArray(merchantList) ? merchantList[0] : (o.merchant as unknown as { store_name: string; slug: string } | null);
                return (
                  <li key={o.id} className="flex items-center justify-between gap-3 p-3">
                    <div>
                      <p className="font-mono text-xs text-muted-foreground">#{o.id.slice(0, 8).toUpperCase()}</p>
                      <p className="text-sm">{merchant?.store_name ?? "—"}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">{formatPrice(o.total, o.currency)}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(o.created_at)} · {o.status}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-4 rounded-md border border-dashed py-10 text-center">
              <Package className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">Du har inga ordrar ännu</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <h2 className="text-base font-semibold">Kontoinfo</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Namn</dt>
              <dd>{profile.full_name ?? "—"}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">E-post</dt>
              <dd>{user?.email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Roll</dt>
              <dd className="capitalize">{profile.role}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
