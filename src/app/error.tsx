"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Något gick fel</p>
      <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
        Oj, något gick snett
      </h1>
      <p className="mt-3 max-w-md text-sm text-muted-foreground">
        Vi loggar felet automatiskt. Försök igen om en stund.
      </p>
      <Button onClick={reset} className="mt-6">
        Försök igen
      </Button>
    </div>
  );
}
