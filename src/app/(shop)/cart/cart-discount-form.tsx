"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { applyCheckoutDiscountAction, clearCheckoutDiscountAction, type DiscountFormState } from "@/app/(shop)/actions/cart-discount";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initial: DiscountFormState = {};

export function CartDiscountForm({ hasApplied }: { hasApplied: boolean }) {
  const [state, formAction, pending] = useActionState(applyCheckoutDiscountAction, initial);

  return (
    <div className="mt-4 rounded-md border border-dashed p-3">
      <p className="text-xs font-medium text-muted-foreground">Rabattkod (första handlaren i korgen)</p>
      {hasApplied ? (
        <form action={clearCheckoutDiscountAction} className="mt-2 flex items-center justify-between gap-2">
          <span className="text-sm text-emerald-800">Rabatt aktiv.</span>
          <Button type="submit" variant="outline" size="sm">
            Ta bort
          </Button>
        </form>
      ) : (
        <form action={formAction} className="mt-2 flex flex-wrap gap-2">
          <div className="flex flex-1 flex-col gap-1">
            <Label htmlFor="discount_code" className="sr-only">
              Kod
            </Label>
            <Input id="discount_code" name="code" placeholder="Kod" className="h-9" />
          </div>
          <Button type="submit" size="sm" className="h-9" disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Använd"}
          </Button>
        </form>
      )}
      {state?.error ? <p className="mt-2 text-xs text-destructive">{state.error}</p> : null}
      {state?.ok ? <p className="mt-2 text-xs text-emerald-800">{state.ok}</p> : null}
    </div>
  );
}
