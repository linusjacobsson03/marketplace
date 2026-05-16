import Link from "next/link";

const groups = [
  {
    title: "Kundservice",
    links: [
      { label: "Kontakta oss", href: "/kundservice" },
      { label: "Frakt & leverans", href: "/info/frakt" },
      { label: "Returer", href: "/info/returer" },
      { label: "Storleksguide", href: "/info/storlekar" },
    ],
  },
  {
    title: "För handlare",
    links: [
      { label: "Sälj på Nordmark", href: "/business" },
      { label: "Skapa säljarkonto (företag)", href: "/register?as=merchant" },
      { label: "Avgifter", href: "/business#avgifter" },
      { label: "Logga in", href: "/login" },
    ],
  },
  {
    title: "Företaget",
    links: [
      { label: "Om Nordmark", href: "/om-oss" },
      { label: "Hållbarhet", href: "/hallbarhet" },
      { label: "Karriär", href: "/karriar" },
      { label: "Press", href: "/press" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t bg-secondary/30">
      <div className="container py-14">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-5">
          <div className="col-span-2">
            <p className="font-display text-2xl font-bold tracking-tight">Nordmark</p>
            <p className="mt-3 max-w-sm text-sm text-muted-foreground">
              En marknadsplats för nordiska modehandlare. Upptäck unika kollektioner från noggrant utvalda varumärken — allt på
              ett ställe.
            </p>
            <form className="mt-5 flex max-w-sm gap-2">
              <input
                type="email"
                placeholder="Din e-postadress"
                className="h-10 flex-1 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <button
                type="submit"
                className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
              >
                Prenumerera
              </button>
            </form>
          </div>
          {groups.map((g) => (
            <div key={g.title}>
              <p className="text-sm font-semibold">{g.title}</p>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {g.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="hover:text-foreground">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t pt-6 text-xs text-muted-foreground md:flex-row md:items-center">
          <p>© {new Date().getFullYear()} Nordmark AB · Org.nr 559000-0000 · Stockholm, Sverige</p>
          <div className="flex gap-4">
            <Link href="/villkor" className="hover:text-foreground">
              Köpvillkor
            </Link>
            <Link href="/integritet" className="hover:text-foreground">
              Integritetspolicy
            </Link>
            <Link href="/cookies" className="hover:text-foreground">
              Cookies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
