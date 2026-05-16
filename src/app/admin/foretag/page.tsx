import { createClient } from "@/lib/supabase/server";
import { StatusButtons } from "./status-buttons";

export const metadata = { title: "B2B-kunder" };

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  none: { label: "Ej ansökt", cls: "bg-muted text-muted-foreground" },
  pending: { label: "Granskas", cls: "bg-amber-100 text-amber-900" },
  approved: { label: "Godkänd", cls: "bg-emerald-100 text-emerald-900" },
  rejected: { label: "Avslagen", cls: "bg-rose-100 text-rose-900" },
};

export default async function AdminB2BPage() {
  const supabase = await createClient();
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, company_name, org_number, vat_number, wholesale_status, billing_email, created_at")
    .eq("account_type", "wholesale")
    .order("created_at", { ascending: false });

  const pending = (profiles ?? []).filter((p) => p.wholesale_status === "pending");
  const others = (profiles ?? []).filter((p) => p.wholesale_status !== "pending");

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Företagskunder</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Godkänn eller avslå B2B-ansökningar. Godkända kunder ser wholesale-priser i butiken.
        </p>
      </header>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Inväntar granskning ({pending.length})
        </h2>
        <ProfileList profiles={pending} />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Hanterade ({others.length})
        </h2>
        <ProfileList profiles={others} />
      </section>
    </div>
  );
}

function ProfileList({
  profiles,
}: {
  profiles: {
    id: string;
    full_name: string | null;
    company_name: string | null;
    org_number: string | null;
    vat_number: string | null;
    wholesale_status: string;
    billing_email: string | null;
    created_at: string;
  }[];
}) {
  if (profiles.length === 0) {
    return <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Inga ansökningar i denna grupp.</p>;
  }
  return (
    <div className="space-y-3">
      {profiles.map((p) => {
        const label = STATUS_LABEL[p.wholesale_status] ?? STATUS_LABEL.none;
        return (
          <article key={p.id} className="rounded-xl border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-display text-lg font-semibold tracking-tight">{p.company_name ?? "Företag"}</p>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${label.cls}`}>{label.label}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Org.nr {p.org_number ?? "—"} · Moms {p.vat_number ?? "—"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Kontakt: {p.full_name ?? "—"}
                  {p.billing_email ? ` · ${p.billing_email}` : ""}
                </p>
                <p className="text-xs text-muted-foreground">
                  Skapad {new Date(p.created_at).toLocaleString("sv-SE")}
                </p>
              </div>
              <StatusButtons profileId={p.id} current={p.wholesale_status as "none" | "pending" | "approved" | "rejected"} />
            </div>
          </article>
        );
      })}
    </div>
  );
}
