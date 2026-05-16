"use client";

import { useTransition, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { connectWooCommerceAction } from "./actions";
import { useRouter } from "next/navigation";

export function WooConnectForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await connectWooCommerceAction(formData);
      if (result.error) {
        setError(result.error);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="site_url">Butiksadress</Label>
        <Input
          id="site_url"
          name="site_url"
          placeholder="https://minbutik.se"
          required
          disabled={pending}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="consumer_key">Consumer Key</Label>
        <Input
          id="consumer_key"
          name="consumer_key"
          placeholder="ck_xxxxxxxxxxxxxxxx"
          required
          disabled={pending}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="consumer_secret">Consumer Secret</Label>
        <Input
          id="consumer_secret"
          name="consumer_secret"
          type="password"
          placeholder="cs_xxxxxxxxxxxxxxxx"
          required
          disabled={pending}
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <p className="text-xs text-muted-foreground">
        Generera API-nycklar i WooCommerce under{" "}
        <span className="font-medium">Inställningar &rarr; Avancerat &rarr; REST API</span>.
      </p>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Ansluter..." : "Anslut WooCommerce"}
      </Button>
    </form>
  );
}
