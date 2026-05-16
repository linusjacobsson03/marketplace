"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveMerchantCustomerNote, type SaveCustomerNoteState } from "./actions";

const initial: SaveCustomerNoteState = {};

export function CustomerNoteForm({
  customerUserId,
  customerEmail,
  initialNotes,
  initialTags,
}: {
  customerUserId: string | null;
  customerEmail: string | null;
  initialNotes: string;
  initialTags: string;
}) {
  const [state, formAction, pending] = useActionState(saveMerchantCustomerNote, initial);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="customer_user_id" value={customerUserId ?? ""} />
      <input type="hidden" name="customer_email" value={customerEmail ?? ""} />

      <div className="space-y-2">
        <Label htmlFor="notes">Anteckning</Label>
        <Textarea id="notes" name="notes" rows={4} defaultValue={initialNotes} placeholder="Intern notis om kunden…" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tags">Taggar (kommaseparerade)</Label>
        <Input id="tags" name="tags" defaultValue={initialTags} placeholder="t.ex. VIP, återkommande" />
      </div>

      {state?.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      {state?.ok ? <p className="text-sm text-green-700">Sparat.</p> : null}

      <Button type="submit" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Spara anteckning
      </Button>
    </form>
  );
}
