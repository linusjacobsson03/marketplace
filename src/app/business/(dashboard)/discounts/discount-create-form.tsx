"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createDiscountCodeAction, type DiscountCrudState } from "./actions";

const initial: DiscountCrudState = {};

export function DiscountCreateForm() {
  const [state, formAction, pending] = useActionState(createDiscountCodeAction, initial);

  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="code">Kod (lagras gemener)</Label>
        <Input id="code" name="code" placeholder="t.ex. hostrea26" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="percent_off">Rabatt %</Label>
        <Input id="percent_off" name="percent_off" type="number" min={1} max={100} defaultValue={10} required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="min_subtotal_kr">Min. delsummo (kr)</Label>
        <Input id="min_subtotal_kr" name="min_subtotal_kr" type="number" min={0} defaultValue={0} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="expires_at">Utgår (valfritt)</Label>
        <Input id="expires_at" name="expires_at" type="date" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="max_redemptions">Max antal inlösen (valfritt)</Label>
        <Input id="max_redemptions" name="max_redemptions" type="number" min={1} placeholder="Tom = obegränsat" />
      </div>
      {state?.error ? <p className="text-sm text-destructive sm:col-span-2">{state.error}</p> : null}
      {state?.ok ? <p className="text-sm text-emerald-700 sm:col-span-2">{state.ok}</p> : null}
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Skapa kod
        </Button>
      </div>
    </form>
  );
}
