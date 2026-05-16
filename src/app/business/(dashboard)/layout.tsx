import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BarChart3,
  Boxes,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Package,
  Percent,
  Plug,
  PenLine,
  Settings,
  Undo2,
  Users,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/app/(auth)/actions";
import { getMerchantForUser, getProfile } from "@/lib/auth";
import { DashboardNavLink } from "./nav-link";

type NavItem = { href: string; label: string; icon: LucideIcon };
type NavGroup = { heading: string; items: NavItem[] };

const navGroups: NavGroup[] = [
  {
    heading: "Översikt",
    items: [{ href: "/business/dashboard", label: "Hem", icon: LayoutDashboard }],
  },
  {
    heading: "Försäljning",
    items: [
      { href: "/business/orders", label: "Ordrar", icon: Package },
      { href: "/business/customers", label: "Kunder", icon: Users },
      { href: "/business/analytics", label: "Analys & rapport", icon: BarChart3 },
      { href: "/business/returns", label: "Returer", icon: Undo2 },
    ],
  },
  {
    heading: "Katalog",
    items: [
      { href: "/business/products", label: "Produkter", icon: Boxes },
      { href: "/business/discounts", label: "Rabatter", icon: Percent },
      { href: "/business/integrations", label: "Integrationer", icon: Plug },
      { href: "/business/inspiration", label: "Inspiration", icon: PenLine },
    ],
  },
  {
    heading: "Ekonomi",
    items: [{ href: "/business/payouts", label: "Utbetalningar", icon: Wallet }],
  },
  {
    heading: "Konto",
    items: [{ href: "/business/settings", label: "Inställningar", icon: Settings }],
  },
];

export default async function MerchantDashboardLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  if (!profile) redirect("/login?redirect=/business/dashboard");
  const merchant = await getMerchantForUser();
  if (!merchant) redirect("/business/onboarding");

  return (
    <div className="flex min-h-screen bg-secondary/30">
      <aside className="hidden w-64 shrink-0 border-r bg-background md:flex md:flex-col">
        <div className="border-b px-6 py-5">
          <Link href="/" className="font-display text-xl font-bold tracking-tight">
            Nordmark
          </Link>
          <p className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">Handlarpanel</p>
        </div>

        <div className="border-b p-5">
          <p className="text-sm font-semibold">{merchant.store_name}</p>
          <Link
            href={`/store/${merchant.slug}`}
            className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            Visa butik <ExternalLink className="h-3 w-3" />
          </Link>
          {!merchant.onboarding_complete ? (
            <p className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-xs text-amber-900">
              Anslut Stripe under Utbetalningar när du ska ta emot betalningar — krävs innan kunder kan betala till
              dig.
            </p>
          ) : merchant.application_rejected_at ? (
            <p className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 px-2 py-1 text-xs text-destructive">
              Er ansökan är avslagen.
              {merchant.application_review_note ? ` Meddelande: ${merchant.application_review_note}` : ""} Ni kan
              skicka in en ny text under Översikt.
            </p>
          ) : !merchant.approved && merchant.ever_approved ? (
            <p className="mt-3 rounded-md border border-muted bg-muted/50 px-2 py-1 text-xs text-muted-foreground">
              Butiken är tillfälligt avpublicerad från marknadsplatsen. Kontakta Nordmark om ni har frågor.
            </p>
          ) : !merchant.approved ? (
            <p className="mt-3 rounded-md border border-blue-300 bg-blue-50 px-2 py-1 text-xs text-blue-900">
              Vi granskar er butiksansökan. Ni kan använda panelen, men kan inte publicera produkter förrän ni blivit
              godkända.
            </p>
          ) : null}
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto p-3">
          {navGroups.map((group) => (
            <div key={group.heading}>
              <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group.heading}
              </p>
              <div className="space-y-1">
                {group.items.map(({ href, label, icon: Icon }) => (
                  <DashboardNavLink key={href} href={href}>
                    <Icon className="h-4 w-4" />
                    {label}
                  </DashboardNavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t p-3">
          <form action={logoutAction}>
            <Button type="submit" variant="ghost" className="w-full justify-start text-muted-foreground">
              <LogOut className="h-4 w-4" /> Logga ut
            </Button>
          </form>
        </div>
      </aside>

      <main className="flex-1">
        <header className="border-b bg-background md:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <Link href="/" className="font-display text-lg font-bold">
              Nordmark
            </Link>
            <span className="text-xs text-muted-foreground">{merchant.store_name}</span>
          </div>
        </header>
        <div className="px-4 py-6 md:px-10 md:py-8">{children}</div>
      </main>
    </div>
  );
}
