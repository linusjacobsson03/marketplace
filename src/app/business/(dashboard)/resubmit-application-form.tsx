"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { resubmitSellerApplication, type ResubmitApplicationState } from "./seller-application-actions";

const initial: ResubmitApplicationState = {};

export function ResubmitApplicationForm({ previousText }: { previousText: string }) {
  const [state, formAction, pending] = useActionState(resubmitSellerApplication, initial);

  return (
    <form action={formAction} className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
      <p className="text-sm font-medium text-destructive">Skicka in en reviderad ansökan</p>
      <p className="text-xs text-muted-foreground">
        Uppdatera texten nedan. Efter inskickning granskar vi ansökan igen.
      </p>
      <div className="space-y-2">
        <Label htmlFor="sellerApplication">Er presentation till Nordmark</Label>
        <Textarea
          id="sellerApplication"
          name="sellerApplication"
          rows={10}
          required
          minLength={150}
          maxLength={8000}
          defaultValue={previousText}
          placeholder="Beskriv företaget, sortiment, varumärken, målgrupp och hur ni tänker sälja på Nordmark."
        />
      </div>
      {state.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
      {state.ok ? <p className="text-sm font-medium text-emerald-700">Ansökan är inskickad igen — vi återkommer efter granskning.</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : null}
        Skicka ny ansökan
      </Button>
    </form>
  );
}
