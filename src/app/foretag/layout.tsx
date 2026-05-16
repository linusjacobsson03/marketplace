import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, FileText, LayoutDashboard, Package, Settings } from "lucide-react";
import { getProfile } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/app/(auth)/actions";
import { DashboardNavLink } from "@/app/business/(dashboard)/nav-link";

const links = [
  { href: "/foretag", label: "Översikt", icon: LayoutDashboard },
  { href: "/foretag/ordrar", label: "Ordrar", icon: Package },
  { href: "/foretag/fakturor", label: "Fakturor", icon: FileText },
  { href: "/foretag/installningar", label: "Företagsuppgifter", icon: Settings },
];

export default async function CompanyLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  if (!profile) redirect("/login?redirect=/foretag");
  if (profile.account_type !== "wholesale") redirect("/register?as=wholesale");

  return (
    <div className="container py-10">
      <div className="grid gap-8 md:grid-cols-[240px_1fr]">
        <aside>
          <div className="rounded-xl border bg-card p-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background">
              <Building2 className="h-4 w-4" />
            </div>
            <p className="mt-3 text-xs uppercase tracking-wide text-muted-foreground">Företagskonto</p>
            <p className="text-base font-semibold">{profile.company_name ?? "Företag"}</p>
            <p className="text-xs text-muted-foreground">{profile.org_number ?? "—"}</p>
            <StatusPill status={profile.wholesale_status} />
          </div>

          <nav className="mt-6 space-y-1">
            {links.map(({ href, label, icon: Icon }) => (
              <DashboardNavLink key={href} href={href}>
                <Icon className="h-4 w-4" />
                {label}
              </DashboardNavLink>
            ))}
          </nav>

          <div className="mt-6 space-y-2 text-xs">
            <Link href="/account" className="block text-muted-foreground hover:text-foreground">
              ↳ Mitt privatkonto
            </Link>
          </div>

          <form action={logoutAction} className="mt-4">
            <Button type="submit" variant="ghost" className="w-full justify-start text-muted-foreground">
              Logga ut
            </Button>
          </form>
        </aside>
        <div>{children}</div>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: "none" | "pending" | "approved" | "rejected" }) {
  const map = {
    none: { label: "Ej ansökt", cls: "bg-muted text-muted-foreground" },
    pending: { label: "Granskas", cls: "bg-amber-100 text-amber-900" },
    approved: { label: "Godkänd", cls: "bg-emerald-100 text-emerald-900" },
    rejected: { label: "Avslagen", cls: "bg-rose-100 text-rose-900" },
  } as const;
  const m = map[status];
  return (
    <span className={`mt-3 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${m.cls}`}>
      {m.label}
    </span>
  );
}
