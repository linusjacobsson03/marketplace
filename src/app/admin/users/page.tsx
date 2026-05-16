import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { createAdminClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { BlockButton } from "./user-actions";

export const metadata = { title: "Admin · Användare" };

const ADMIN_EMAIL = "linusjacobsson33@gmail.com";

const roleLabels: Record<string, string> = {
  customer: "Kund",
  merchant: "Handlare",
  admin: "Admin",
};

export default async function AdminUsersPage() {
  const admin = createAdminClient();

  // Fetch all auth users (email, id, created_at, last_sign_in_at)
  const { data: authData } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const authUsers = authData?.users ?? [];

  // Fetch all profiles
  const userIds = authUsers.map((u) => u.id);
  const { data: profiles } =
    userIds.length > 0
      ? await admin.from("profiles").select("id, role, full_name, blocked, blocked_at, blocked_reason").in("id", userIds)
      : { data: [] };

  const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));

  // Merge and sort: blocked first, then by created desc
  const merged = authUsers
    .filter((u) => u.email !== ADMIN_EMAIL)
    .map((u) => ({ ...u, profile: profileById.get(u.id) ?? null }))
    .sort((a, b) => {
      const aBlocked = a.profile?.blocked ? 1 : 0;
      const bBlocked = b.profile?.blocked ? 1 : 0;
      if (bBlocked !== aBlocked) return bBlocked - aBlocked;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

  const totalCount    = merged.length;
  const blockedCount  = merged.filter((u) => u.profile?.blocked).length;
  const merchantCount = merged.filter((u) => u.profile?.role === "merchant").length;
  const customerCount = merged.filter((u) => u.profile?.role === "customer").length;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Användare</h1>
        <p className="mt-1 text-sm text-muted-foreground">Alla registrerade konton på plattformen.</p>
      </header>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Totalt", value: totalCount },
          { label: "Kunder", value: customerCount },
          { label: "Handlare", value: merchantCount },
          { label: "Blockerade", value: blockedCount },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border bg-card p-4">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="font-display mt-1 text-2xl font-semibold">{s.value}</p>
          </div>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-sm">
              <thead className="bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Namn / E-post</th>
                  <th className="px-4 py-3">Roll</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Senast inloggad</th>
                  <th className="px-4 py-3">Skapad</th>
                  <th className="px-4 py-3 text-right">Åtgärd</th>
                </tr>
              </thead>
              <tbody>
                {merged.map((u) => {
                  const p = u.profile;
                  const isBlocked = !!p?.blocked;
                  return (
                    <tr key={u.id} className={`border-t ${isBlocked ? "bg-destructive/5" : ""}`}>
                      <td className="px-4 py-3">
                        <p className="font-medium">{p?.full_name ?? "—"}</p>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={p?.role === "merchant" ? "outline" : "muted"}>
                          {roleLabels[p?.role ?? "customer"] ?? p?.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        {isBlocked ? (
                          <div>
                            <Badge variant="destructive">Blockerad</Badge>
                            {p?.blocked_reason && (
                              <p className="mt-1 text-xs text-muted-foreground">{p.blocked_reason}</p>
                            )}
                            {p?.blocked_at && (
                              <p className="text-xs text-muted-foreground">{formatDate(p.blocked_at)}</p>
                            )}
                          </div>
                        ) : (
                          <Badge variant="success">Aktiv</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {u.last_sign_in_at ? formatDate(u.last_sign_in_at) : "—"}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{formatDate(u.created_at)}</td>
                      <td className="px-4 py-3 text-right">
                        <BlockButton userId={u.id} blocked={isBlocked} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
