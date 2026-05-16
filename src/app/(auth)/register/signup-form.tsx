"use client";

import { useActionState, useState } from "react";
import { Building2, Loader2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { signupAction, type ActionState } from "../actions";

const initialState: ActionState = {};

type AccountKind = "customer" | "merchant";

const OPTIONS: { kind: AccountKind; label: string; desc: string; Icon: typeof User }[] = [
  { kind: "customer", label: "Köpare", desc: "Handla som privatperson", Icon: User },
  { kind: "merchant", label: "Säljare", desc: "Företagskonto — sälj på Nordmark", Icon: Building2 },
];

export function SignupForm({
  initialAccountKind = "customer",
}: {
  initialAccountKind?: AccountKind;
}) {
  const [kind, setKind] = useState<AccountKind>(
    initialAccountKind === "merchant" ? "merchant" : "customer",
  );
  const [state, formAction, pending] = useActionState(signupAction, initialState);

  return (
    <form action={formAction} className="space-y-5">
      <div className="grid grid-cols-2 gap-2">
        {OPTIONS.map(({ kind: k, label, desc, Icon }) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            className={cn(
              "rounded-lg border bg-background p-3 text-left transition-colors cursor-pointer",
              kind === k
                ? "border-foreground bg-foreground/5 ring-1 ring-foreground"
                : "border-input hover:border-foreground/40",
            )}
          >
            <Icon className="h-5 w-5" />
            <p className="mt-2 text-sm font-semibold">{label}</p>
            <p className="text-[11px] text-muted-foreground">{desc}</p>
          </button>
        ))}
      </div>
      <input type="hidden" name="accountKind" value={kind} />

      <div className="space-y-2">
        <Label htmlFor="fullName">{kind === "merchant" ? "Kontaktperson" : "Namn"}</Label>
        <Input id="fullName" name="fullName" autoComplete="name" required />
      </div>

      {kind === "merchant" ? (
        <div className="space-y-4 rounded-lg border bg-secondary/30 p-4">
          <div>
            <p className="text-sm font-medium">Företagsuppgifter</p>
            <p className="text-xs text-muted-foreground">
              Vi använder uppgifterna i din butiksprofil och för utbetalningar enligt våra villkor.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="companyName">Företagsnamn</Label>
            <Input id="companyName" name="companyName" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="orgNumber">Org.nr</Label>
              <Input id="orgNumber" name="orgNumber" placeholder="556xxx-xxxx" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="vatNumber">Moms-nr (valfritt)</Label>
              <Input id="vatNumber" name="vatNumber" placeholder="SE556xxxxxxxxx01" />
            </div>
          </div>
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="email">E-post</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Lösenord</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={6} required />
      </div>

      {state?.error ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : null}
        {kind === "merchant" ? "Skapa säljarkonto" : "Skapa konto"}
      </Button>

      <p className="text-xs text-muted-foreground">
        {kind === "merchant"
          ? `Som säljare betalar du 0 kr i månadsavgift — vi tar en plattformsavgift om ${
              process.env.NEXT_PUBLIC_PLATFORM_FEE_PERCENT ?? "8"
            }% per försäljning. Efter registrering guidar vi dig att sätta upp butik och betalningar.`
          : "Genom att skapa konto godkänner du våra köpvillkor och integritetspolicy."}
      </p>
    </form>
  );
}
