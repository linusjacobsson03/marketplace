import { redirect } from "next/navigation";
import { Heart, Package, User } from "lucide-react";
import { getProfile } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/app/(auth)/actions";
import { DashboardNavLink } from "@/app/business/(dashboard)/nav-link";

const links = [
  { href: "/account", label: "Profil", icon: User },
  { href: "/account/orders", label: "Ordrar", icon: Package },
  { href: "/account/favorites", label: "Favoriter", icon: Heart },
];

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  if (!profile) redirect("/login?redirect=/account");

  return (
    <div className="container py-10">
      <div className="grid gap-8 md:grid-cols-[220px_1fr]">
        <aside>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Mitt konto</p>
          <p className="mt-1 text-base font-semibold">{profile.full_name ?? "Välkommen"}</p>
          <nav className="mt-6 space-y-1">
            {links.map(({ href, label, icon: Icon }) => (
              <DashboardNavLink key={href} href={href}>
                <Icon className="h-4 w-4" />
                {label}
              </DashboardNavLink>
            ))}
          </nav>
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
