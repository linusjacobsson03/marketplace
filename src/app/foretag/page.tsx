import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, Hourglass, XCircle } from "lucide-react";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Företagskonto" };

export default async function CompanyDashboardPage() {
  const profile = await getProfile();
  if (!profile) return null;
  const supabase = await createClient();

  const { data: orders } = await supabase
    .from("orders")
    .select("id, total, order_type, status, created_at, merchant:merchants(store_name, slug)")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(5);

  const orderCount = orders?.length ?? 0;
  const wholesaleSpend = (orders ?? [])
    .filter((o) => o.order_type === "wholesale")
    .reduce((s, o) => s + (o.total ?? 0), 0);

  const status = profile.wholesale_status;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
          Hej {profile.company_name ?? profile.full_name}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {status === "approved"
            ? "Du är godkänd företagskund och ser wholesale-priser från handlare som erbjuder B2B."
            : status === "pending"
              ? "Vi granskar din ansökan. Du kan handla i konsumentläge under tiden."
              : status === "rejected"
                ? "Din ansökan blev tyvärr avslagen. Kontakta oss om du tror det är fel."
                : "Komplettera dina företagsuppgifter för att ansöka om B2B-priser."}
        </p>
      </header>

      <StatusBanner status={status} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Senaste 5 ordrar" value={orderCount.toString()} />
        <StatCard label="B2B-orderbelopp" value={formatPrice(wholesaleSpend, "SEK")} />
        <StatCard label="Konto-typ" value={status === "approved" ? "B2B aktivt" : "Privatläge"} />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Senaste ordrar</CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/foretag/ordrar">
              Alla <ArrowRight className="h-3 w-3" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {orders && orders.length > 0 ? (
            <ul className="divide-y">
              {orders.map((o) => (
                <li key={o.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-sm font-medium">
                      {(o.merchant as unknown as { store_name?: string })?.store_name ?? "Handlare"} ·{" "}
                      <span className="font-mono text-xs text-muted-foreground">{o.id.slice(0, 8)}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(o.created_at).toLocaleString("sv-SE")} ·{" "}
                      {o.order_type === "wholesale" ? "B2B" : "Konsumentorder"}
                    </p>
                  </div>
                  <p className="text-sm font-semibold">{formatPrice(o.total, "SEK")}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">Inga ordrar än.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tips för företagskunder</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>
            <Building2 className="mr-1 inline h-4 w-4" />
            Sök efter handlare som erbjuder B2B genom att leta efter{" "}
            <strong className="text-foreground">&ldquo;säljer även B2B&rdquo;</strong> på deras butik eller produkter.
          </p>
          <p>
            Vissa handlare har minsta orderbelopp eller minsta antal per artikel för att låsa upp wholesale-priset.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-2xl font-semibold">{value}</p>
    </div>
  );
}

function StatusBanner({ status }: { status: "none" | "pending" | "approved" | "rejected" }) {
  if (status === "approved") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
        <BadgeCheck className="h-5 w-5 shrink-0" />
        <div>
          <p className="font-medium">Företagskonto godkänt</p>
          <p className="text-sm">Du ser nu automatiskt wholesale-priser i butiken där det finns.</p>
        </div>
      </div>
    );
  }
  if (status === "pending") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
        <Hourglass className="h-5 w-5 shrink-0" />
        <div>
          <p className="font-medium">Ansökan granskas (1–2 arbetsdagar)</p>
          <p className="text-sm">
            Vi kontrollerar företagsuppgifterna mot Bolagsverket. Du får ett mejl när det är klart.
          </p>
        </div>
      </div>
    );
  }
  if (status === "rejected") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-900">
        <XCircle className="h-5 w-5 shrink-0" />
        <div>
          <p className="font-medium">Ansökan avslagen</p>
          <p className="text-sm">
            Kontakta oss på <a href="mailto:b2b@nordmark.test" className="underline">b2b@nordmark.test</a> om du tror att det är fel.
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-3 rounded-xl border bg-secondary/40 p-4">
      <Building2 className="h-5 w-5 shrink-0" />
      <div>
        <p className="font-medium">Komplettera företagsuppgifter</p>
        <p className="text-sm text-muted-foreground">
          Lägg in org.nr och fakturaadress under{" "}
          <Link href="/foretag/installningar" className="underline">
            Företagsuppgifter
          </Link>{" "}
          så aktiverar vi B2B.
        </p>
      </div>
    </div>
  );
}
