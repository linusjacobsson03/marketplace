import Link from "next/link";
import { Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Returer" };

export default async function ReturnsListPage() {
  const merchant = await getMerchantForUser();
  if (!merchant) return null;
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("merchant_return_requests")
    .select("id, status, reason, created_at, orders:orders(id, customer_email, total, currency)")
    .eq("merchant_id", merchant.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-3xl font-semibold tracking-tight">
            <Undo2 className="h-8 w-8 text-muted-foreground" />
            Returer
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Registrera och följ returärenden kopplade till dina ordrar.</p>
        </div>
        <Button asChild>
          <Link href="/business/returns/new">Ny retur</Link>
        </Button>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ärenden</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {rows?.length ? (
            rows.map((r) => {
              const rawOrder = r.orders as
                | { id: string; customer_email: string | null; total: number; currency: string }
                | { id: string; customer_email: string | null; total: number; currency: string }[]
                | null;
              const o = Array.isArray(rawOrder) ? rawOrder[0] : rawOrder;
              return (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 py-3 last:border-0"
                >
                  <div>
                    <Link href={`/business/returns/${r.id}`} className="font-medium text-primary hover:underline">
                      #{r.id.slice(0, 8)}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      Order {o?.id.slice(0, 8) ?? "—"} · {o?.customer_email ?? "—"} · {formatDateTime(r.created_at)}
                    </p>
                    <p className="text-xs capitalize">Status: {r.status}</p>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/business/returns/${r.id}`}>Öppna</Link>
                  </Button>
                </div>
              );
            })
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">Inga returer registrerade.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
