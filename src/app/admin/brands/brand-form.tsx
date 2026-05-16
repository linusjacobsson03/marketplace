"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createBrandAction } from "../categories/actions";

const initial = { error: undefined as string | undefined, ok: undefined as boolean | undefined };

export function BrandForm() {
  const [state, formAction, pending] = useActionState(createBrandAction, initial);
  if (state?.ok) toast.success("Märke skapat");
  return (
    <form action={formAction} className="mt-4 space-y-3">
      <div className="space-y-2">
        <Label htmlFor="name">Namn</Label>
        <Input id="name" name="name" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="logo_url">Logo-URL (valfritt)</Label>
        <Input id="logo_url" name="logo_url" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Beskrivning</Label>
        <Textarea id="description" name="description" rows={3} />
      </div>
      {state?.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? <Loader2 className="animate-spin" /> : null}
        Skapa märke
      </Button>
    </form>
  );
}
