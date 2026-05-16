import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  CreditCard,
  Globe,
  LayoutGrid,
  Package,
  Percent,
  Search,
  Shield,
  Store,
  Tag,
  Truck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getMerchantForUser, getProfile } from "@/lib/auth";

const fee = process.env.NEXT_PUBLIC_PLATFORM_FEE_PERCENT ?? "8";

export const metadata = {
  title: "Sälj på Nordmark",
  description: "Starta din butik på Nordmark — 0 kr i månadsavgift, nordisk katalog och Stripe-utbetalningar.",
};

export default async function HandlareLandingPage() {
  const profile = await getProfile();
  const merchant = await getMerchantForUser();
  if (profile?.role === "merchant" && merchant) {
    redirect("/business/dashboard");
  }

  const heroImage =
    "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=2000&q=80";

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="font-display text-xl font-bold tracking-tight">
            Nordmark
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link href="/login?redirect=/business/onboarding">Logga in</Link>
            </Button>
            <Button asChild>
              <Link href="/register?as=merchant">Skapa säljarkonto</Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0">
          <Image src={heroImage} alt="" fill priority className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/30" />
        </div>
        <div className="container relative py-24 md:py-32">
          <p className="text-xs font-medium uppercase tracking-[0.25em] text-white/70">För handlare</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-tight tracking-tight text-white md:text-6xl">
            Din egen butik — på Nordmarks marknadsplats.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-white/85">
            0 kr i månadsavgift. Vi tar {fee}% per försäljning. Stripe Connect för utbetalningar, produkthantering,
            ordrar, analys och SEO — allt på ett ställe.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="secondary">
              <Link href="/register?as=merchant">
                Skapa säljarkonto <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <Link href="/login?redirect=/business/dashboard">Logga in</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="border-b bg-secondary/40 py-16">
        <div className="container">
          <h2 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">Allt du behöver för att sälja</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Bygg ut din butikssida, optimera för Google, följ försäljning och håll koll på kunder — samma tänk som i
            Shopify, men för att ligga på Nordmark.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={Percent}
              title="Ingen månadsavgift"
              desc={`Vi tar ${fee}% i plattformsavgift när du säljer. Inget bindande avtal.`}
            />
            <FeatureCard icon={CreditCard} title="Stripe-utbetalningar" desc="KYC, split-betalningar och utbetalningar till ditt konto." />
            <FeatureCard icon={LayoutGrid} title="Mega-katalog" desc="Koppla produkter till tusentals kategorier som kunder redan bläddrar i." />
            <FeatureCard icon={Store} title="Egen butikssida" desc="Banner, logo, hero, om oss, kontakt och accentfärg." />
            <FeatureCard icon={BarChart3} title="Analys" desc="Försäljning 30 dagar, AOV, topprodukter och kategorier." />
            <FeatureCard icon={Globe} title="SEO" desc="Meta-titel, beskrivning och delningsbild per produkt och butik." />
            <FeatureCard icon={Users} title="Kunder / CRM" desc="Se vem som köpt, total spend och anteckningar per kund." />
            <FeatureCard icon={Search} title="Synlighet" desc="Dina produkter dyker upp i sök, filter och varumärken." />
            <FeatureCard icon={Truck} title="Frakt" desc="Fri frakt-tröskel för kunder — egna fraktzoner kommer snart." />
            <FeatureCard icon={Package} title="Varianter & lager" desc="Storlek, färg, SKU och lager per variant." />
            <FeatureCard icon={Shield} title="Tryggt" desc="RLS i databasen och säkra server actions." />
            <FeatureCard icon={Tag} title="Rabattkoder" desc="Skapa koder med procent eller fast belopp i handlarportalen." />
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="container grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">Så funkar det</h2>
            <ol className="mt-6 space-y-6">
              <li className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-foreground text-sm font-bold text-background">
                  1
                </span>
                <div>
                  <p className="font-semibold">Skapa konto & butik</p>
                  <p className="text-sm text-muted-foreground">Registrera dig som säljare och fyll i butiksprofil.</p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-foreground text-sm font-bold text-background">
                  2
                </span>
                <div>
                  <p className="font-semibold">Koppla Stripe</p>
                  <p className="text-sm text-muted-foreground">Koppla Stripe under Utbetalningar när du ska ta emot pengar — inte direkt vid registrering.</p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-foreground text-sm font-bold text-background">
                  3
                </span>
                <div>
                  <p className="font-semibold">Godkännande & live</p>
                  <p className="text-sm text-muted-foreground">När Nordmark godkänt din butik syns du för kunder.</p>
                </div>
              </li>
            </ol>
          </div>
          <div className="rounded-2xl border bg-card p-8 shadow-sm" id="avgifter">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Pris</p>
            <p className="mt-2 font-display text-4xl font-semibold">0 kr</p>
            <p className="text-sm text-muted-foreground">per månad</p>
            <p className="mt-6 text-sm">
              <span className="font-semibold">{fee}%</span> plattformsavgift per lyckad betalning. Inga dolda
              startavgifter.
            </p>
            <Button asChild className="mt-8 w-full" size="lg">
              <Link href="/register?as=merchant">Kom igång</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="border-t bg-secondary/30 py-16">
        <div className="container max-w-3xl">
          <h2 className="font-display text-2xl font-semibold tracking-tight">Vanliga frågor</h2>
          <dl className="mt-8 space-y-6">
            <div>
              <dt className="font-medium">När får jag pengarna?</dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                Utbetalningar sker via Stripe enligt deras schema när en order är betald.
              </dd>
            </div>
            <div>
              <dt className="font-medium">När syns mina produkter på Nordmark?</dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                När din butik godkänts av oss och en produkt har status &quot;Aktiv&quot; visas den i sök, kategorier och på
                produktsidan.
              </dd>
            </div>
            <div>
              <dt className="font-medium">Äger jag mina kundrelationer?</dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                Du ser ordrar och kan anteckna per kund i Kunder-vyn. E-postmarknadsföring byggs ut senare.
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="border-t py-16">
        <div className="container flex flex-col items-center gap-4 text-center">
          <h2 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">Redo att sälja?</h2>
          <p className="max-w-md text-sm text-muted-foreground">Skapa konto på under en minut och börja lägga upp produkter.</p>
          <Button asChild size="lg">
            <Link href="/register?as=merchant">Skapa säljarkonto</Link>
          </Button>
        </div>
      </section>

      <footer className="border-t py-8 text-center text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Tillbaka till Nordmark
        </Link>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  desc,
}: {
  icon: typeof Store;
  title: string;
  desc: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-5 transition-shadow hover:shadow-md">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary">
        <Icon className="h-5 w-5" />
      </div>
      <p className="mt-3 font-semibold">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
    </div>
  );
}
