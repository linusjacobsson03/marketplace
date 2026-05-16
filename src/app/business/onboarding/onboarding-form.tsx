"use client";

import { useActionState, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveMerchantInfo, type OnboardingState } from "./actions";
import { slugify } from "@/lib/utils";

const initialState: OnboardingState = {};

export function OnboardingForm() {
  const [state, formAction, pending] = useActionState(saveMerchantInfo, initialState);
  const [storeName, setStoreName] = useState("");
  const [slug, setSlug] = useState("");

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="storeName">Butikens namn</Label>
        <Input
          id="storeName"
          name="storeName"
          required
          value={storeName}
          onChange={(e) => {
            setStoreName(e.target.value);
            setSlug(slugify(e.target.value));
          }}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="slug">URL-slug</Label>
        <div className="flex items-center rounded-md border border-input bg-background">
          <span className="px-3 text-sm text-muted-foreground">nordmark.se/store/</span>
          <Input
            id="slug"
            name="slug"
            value={slug}
            onChange={(e) => setSlug(slugify(e.target.value))}
            className="border-0 px-0 focus-visible:ring-0 focus-visible:ring-offset-0"
            placeholder="din-butik"
            required
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Kort butiksbeskrivning</Label>
        <p className="text-xs text-muted-foreground">Visas på er butikssida för kunder (max 500 tecken).</p>
        <Textarea
          id="description"
          name="description"
          rows={4}
          placeholder="T.ex. värderingar, stil, vad kunder kan förvänta sig."
          required
          maxLength={500}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="sellerApplication">Ansökan till Nordmark</Label>
        <p className="text-xs text-muted-foreground">
          Beskriv <strong>utförligt</strong> ert företag (juridisk enhet, org.nr finns redan vid registrering), vad ni ska
          sälja, varumärken/kategorier, målgrupp och hur ni tänker driva butiken. Detta granskas manuellt innan ni kan
          publicera produkter.
        </p>
        <Textarea
          id="sellerApplication"
          name="sellerApplication"
          rows={12}
          minLength={150}
          maxLength={8000}
          placeholder="Minst 150 tecken. Exempel: Vi är … AB, har sålt … i X år, vill erbjuda … på Nordmark …"
          required
        />
      </div>

      {state?.error ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : null}
        Spara och fortsätt
      </Button>
    </form>
  );
}
