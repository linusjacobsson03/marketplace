import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OnboardingForm } from "./onboarding-form";
import { getMerchantForUser, getProfile } from "@/lib/auth";
import { cn } from "@/lib/utils";

export const metadata = { title: "Skapa din butik" };

export default async function MerchantOnboardingPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login?redirect=/business/onboarding");

  const merchant = await getMerchantForUser();

  const step1Done = !!merchant;
  const stripeDone = !!merchant?.onboarding_complete;

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col px-6 py-10">
      <Link href="/" className="font-display text-2xl font-bold tracking-tight">
        Nordmark
      </Link>

      <h1 className="mt-10 font-display text-3xl font-semibold tracking-tight md:text-4xl">Skapa din butik</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Fyll i butiksinfo och en <strong>utförlig ansökan</strong> om ert företag och vad ni ska sälja — Nordmark
        granskar den innan ni kan publicera produkter. Stripe för utbetalningar gör ni senare under{" "}
        <strong>Utbetalningar</strong>.
      </p>

      <ol className="mt-10 space-y-3">
        <Step done={step1Done} index={1} title="Butiksinfo & ansökan" />
        <Step done={stripeDone} index={2} title="Stripe (under Utbetalningar, när du är redo)" />
      </ol>

      <div className="mt-10 rounded-xl border bg-card p-6">
        {!step1Done ? (
          <>
            <h2 className="text-lg font-semibold">Steg 1 · Butiksinfo</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Kort butikstext för kunder och en längre ansökan till Nordmark (granskas innan publicering).
            </p>
            <div className="mt-5">
              <OnboardingForm />
            </div>
          </>
        ) : (
          <>
            <CheckCircle2 className="h-10 w-10 text-emerald-600" />
            <h2 className="mt-3 text-lg font-semibold">Butiken är skapad</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Fortsätt i panelen med produkter och inställningar. När du vill kunna ta emot betalningar går du till{" "}
              <strong>Utbetalningar</strong> och slutför Stripe där — du behöver inte göra det nu.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/business/dashboard">
                  Öppna panelen <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/business/payouts">Utbetalningar &amp; Stripe</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/business/products/new">Lägg till produkt</Link>
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Step({ done, index, title }: { done: boolean; index: number; title: string }) {
  return (
    <li className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3">
      {done ? (
        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
      ) : (
        <Circle className="h-5 w-5 text-muted-foreground" />
      )}
      <span className={cn("text-sm font-medium", done ? "" : "text-muted-foreground")}>
        {index}. {title}
      </span>
    </li>
  );
}
