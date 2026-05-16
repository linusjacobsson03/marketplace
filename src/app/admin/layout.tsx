import Link from "next/link";
import { redirect } from "next/navigation";
import { Boxes, BookOpen, LayoutDashboard, Package, Tags, UserCog, Users } from "lucide-react";
import { getProfile, getUser } from "@/lib/auth";
import { logoutAction } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { DashboardNavLink } from "@/app/business/(dashboard)/nav-link";

const ADMIN_EMAIL = "linusjacobsson33@gmail.com";

const links = [
  { href: "/admin", label: "Översikt", icon: LayoutDashboard },
  { href: "/admin/merchants", label: "Handlare", icon: Users },
  { href: "/admin/produkter", label: "Produkter", icon: Package },
  { href: "/admin/categories", label: "Kategorier", icon: Boxes },
  { href: "/admin/brands", label: "Märken", icon: Tags },
  { href: "/admin/users", label: "Användare", icon: UserCog },
  { href: "/admin/blog", label: "Blogg", icon: BookOpen },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [profile, user] = await Promise.all([getProfile(), getUser()]);
  if (!profile || !user) redirect("/login?redirect=/admin");
  if (profile.role !== "admin" || user.email !== ADMIN_EMAIL) redirect("/");

  return (
    <div className="flex min-h-screen bg-secondary/30">
      <aside className="hidden w-60 shrink-0 border-r bg-background md:flex md:flex-col">
        <div className="border-b px-6 py-5">
          <Link href="/" className="font-display text-xl font-bold tracking-tight">
            Nordmark
          </Link>
          <p className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">Admin</p>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {links.map(({ href, label, icon: Icon }) => (
            <DashboardNavLink key={href} href={href}>
              <Icon className="h-4 w-4" />
              {label}
            </DashboardNavLink>
          ))}
        </nav>
        <div className="border-t p-3">
          <form action={logoutAction}>
            <Button type="submit" variant="ghost" className="w-full justify-start text-muted-foreground">
              Logga ut
            </Button>
          </form>
        </div>
      </aside>
      <main className="flex-1 px-4 py-6 md:px-10 md:py-8">{children}</main>
    </div>
  );
}
