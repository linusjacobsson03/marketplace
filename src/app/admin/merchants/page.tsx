import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MerchantReviewActions } from "./merchant-review-actions";
import { createAdminClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Admin · Handlare" };

type ProfileRow = {
  id: string;
  full_name: string | null;
  company_name: string | null;
  org_number: string | null;
  vat_number: string | null;
};

type MerchantRow = {
  id: string;
  slug: string;
  store_name: string;
  description: string | null;
  seller_application: string;
  approved: boolean;
  ever_approved: boolean;
  application_rejected_at: string | null;
  application_review_note: string | null;
  onboarding_complete: boolean;
  created_at: string;
  owner_id: string;
};

export default async function AdminMerchantsPage() {
  const admin = createAdminClient();
  const { data: merchants } = await admin
    .from("merchants")
    .select(
      "id, slug, store_name, description, seller_application, approved, ever_approved, application_rejected_at, application_review_note, onboarding_complete, created_at, owner_id",
    )
    .order("approved", { ascending: true })
    .order("created_at", { ascending: false });

  const list = (merchants ?? []) as MerchantRow[];
  const ownerIds = [...new Set(list.map((m) => m.owner_id))];
  const { data: profiles } =
    ownerIds.length > 0
      ? await admin.from("profiles").select("id, full_name, company_name, org_number, vat_number").in("id", ownerIds)
      : { data: [] as ProfileRow[] };

  const profileByOwner = new Map((profiles ?? []).map((p) => [p.id, p as ProfileRow]));

  const pendingReview = list.filter((m) => !m.approved && !m.application_rejected_at && !m.ever_approved);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Handlare</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Granska nya ansökningar. Under godkännande kan säljare använda panelen men inte publicera produkter på
          marknadsplatsen.
        </p>
      </header>

      {pendingReview.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold tracking-tight">Ansökningar att granska</h2>
          <div className="grid gap-4">
            {pendingReview.map((m) => {
              const p = profileByOwner.get(m.owner_id);
              return (
                <Card key={m.id} className="border-amber-200/80 bg-amber-50/30">
                  <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <CardTitle className="text-base">{m.store_name}</CardTitle>
                      <CardDescription className="font-mono text-xs">/store/{m.slug}</CardDescription>
                      <p className="mt-1 text-xs text-muted-foreground">Inskickad {formatDate(m.created_at)}</p>
                    </div>
                    <MerchantReviewActions
                      merchantId={m.id}
                      approved={m.approved}
                      everApproved={m.ever_approved}
                      rejectedAt={m.application_rejected_at}
                    />
                  </CardHeader>
                  <CardContent className="space-y-4 text-sm">
                    <div className="rounded-md border bg-background p-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Kontoinnehavare (profil)
                      </p>
                      <ul className="mt-2 space-y-1 text-muted-foreground">
                        <li>
                          <span className="font-medium text-foreground">Namn:</span> {p?.full_name ?? "—"}
                        </li>
                        <li>
                          <span className="font-medium text-foreground">Företag:</span> {p?.company_name ?? "—"}
                        </li>
                        <li>
                          <span className="font-medium text-foreground">Org.nr:</span> {p?.org_number ?? "—"}
                        </li>
                        {p?.vat_number ? (
                          <li>
                            <span className="font-medium text-foreground">Momsnr:</span> {p.vat_number}
                          </li>
                        ) : null}
                      </ul>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Kort butikstext (publikt)
                      </p>
                      <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{m.description ?? "—"}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Fullständig ansökan
                      </p>
                      <p className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-md border bg-muted/30 p-3 text-foreground">
                        {m.seller_application}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      ) : null}

      <section>
        <h2 className="mb-3 text-lg font-semibold tracking-tight">Alla handlare</h2>
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Butik</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Stripe</th>
                    <th className="px-4 py-3">Skapad</th>
                    <th className="px-4 py-3 text-right">Åtgärder</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((m) => {
                    const p = profileByOwner.get(m.owner_id);
                    let statusLabel = "Godkänd";
                    let variant: "success" | "muted" | "destructive" | "outline" = "success";
                    if (!m.approved && m.application_rejected_at) {
                      statusLabel = "Avslagen";
                      variant = "destructive";
                    } else if (!m.approved && m.ever_approved) {
                      statusLabel = "Avpublicerad";
                      variant = "outline";
                    } else if (!m.approved) {
                      statusLabel = "Väntar granskning";
                      variant = "muted";
                    }
                    return (
                      <tr key={m.id} className="border-t">
                        <td className="px-4 py-3 align-top">
                          <Link href={`/store/${m.slug}`} target="_blank" className="font-medium hover:underline">
                            {m.store_name}
                          </Link>
                          <p className="line-clamp-2 text-xs text-muted-foreground">{m.description}</p>
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {p?.company_name ? `${p.company_name} · ` : null}
                            {p?.org_number ?? ""}
                          </p>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <Badge variant={variant}>{statusLabel}</Badge>
                          {m.application_review_note ? (
                            <p className="mt-2 max-w-xs text-xs text-muted-foreground">
                              Anteckning: {m.application_review_note}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 align-top">
                          {m.onboarding_complete ? (
                            <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Klar
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                              <XCircle className="h-3.5 w-3.5" /> Inte klar
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 align-top text-muted-foreground">{formatDate(m.created_at)}</td>
                        <td className="px-4 py-3 text-right align-top">
                          <MerchantReviewActions
                            merchantId={m.id}
                            approved={m.approved}
                            everApproved={m.ever_approved}
                            rejectedAt={m.application_rejected_at}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
