import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";
import { parseCustomerRouteParam } from "@/lib/merchant-customer-id";
import { formatPrice } from "@/lib/utils";
import { CustomerNoteForm } from "../customer-note-form";

export const metadata = { title: "Kund" };

export default async function MerchantCustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params;
  const id = decodeURIComponent(rawId);
  const parsed = parseCustomerRouteParam(id);
  if (!parsed) notFound();

  const merchant = await getMerchantForUser();
  if (!merchant) notFound();

  const supabase = await createClient();

  let ordersQuery = supabase
    .from("orders")
    .select("id, total, status, customer_email, created_at, shipping_address")
    .eq("merchant_id", merchant.id)
    .in("status", ["paid", "fulfilled"])
    .order("created_at", { ascending: false });

  if ("userId" in parsed) ordersQuery = ordersQuery.eq("user_id", parsed.userId);
  else ordersQuery = ordersQuery.is("user_id", null).ilike("customer_email", parsed.email);

  const { data: orders } = await ordersQuery;

  if (!orders?.length) notFound();

  const lifetime = orders.reduce((s, o) => s + (o.total ?? 0), 0);
  const aov = Math.round(lifetime / orders.length);

  let noteQuery = supabase.from("merchant_customer_notes").select("notes, tags").eq("merchant_id", merchant.id);
  if ("userId" in parsed) noteQuery = noteQuery.eq("customer_user_id", parsed.userId);
  else noteQuery = noteQuery.is("customer_user_id", null).eq("customer_email", parsed.email);

  const { data: noteRow } = await noteQuery.maybeSingle();
  const tagsStr = Array.isArray(noteRow?.tags) ? (noteRow!.tags as string[]).join(", ") : "";

  const displayEmail =
    "email" in parsed
      ? parsed.email
      : (orders.find((o) => o.customer_email)?.customer_email as string | undefined) ?? null;

  return (
    <div className="space-y-6">
      <Link
        href="/business/customers"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        Alla kunder
      </Link>

      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          {displayEmail ?? ("userId" in parsed ? `Kund ${parsed.userId.slice(0, 8)}…` : "Kund")}
        </h1>
        {displayEmail && "userId" in parsed ? (
          <p className="mt-1 text-sm text-muted-foreground">{displayEmail}</p>
        ) : null}
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Lifetime spend</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl font-semibold">{formatPrice(lifetime)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">AOV</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl font-semibold">{formatPrice(aov)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Ordrar</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl font-semibold">{orders.length}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ordrar</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {orders.map((o) => (
            <div key={o.id} className="flex flex-wrap justify-between gap-2 border-b border-border/60 py-2 last:border-0">
              <span className="text-muted-foreground">{new Date(o.created_at).toLocaleString("sv-SE")}</span>
              <span className="font-medium">{formatPrice(o.total ?? 0)}</span>
              <span className="w-full text-xs text-muted-foreground md:w-auto">{o.status}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Anteckningar &amp; taggar</CardTitle>
        </CardHeader>
        <CardContent>
          <CustomerNoteForm
            customerUserId={"userId" in parsed ? parsed.userId : null}
            customerEmail={"email" in parsed ? parsed.email : null}
            initialNotes={noteRow?.notes ?? ""}
            initialTags={tagsStr}
          />
        </CardContent>
      </Card>
    </div>
  );
}
