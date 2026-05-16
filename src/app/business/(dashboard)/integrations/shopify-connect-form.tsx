"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { connectShopifyManualAction } from "./actions";

export function ShopifyConnectForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await connectShopifyManualAction(formData);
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
        <Label htmlFor="shop_url">Butiksadress</Label>
        <Input
          id="shop_url"
          name="shop_url"
          placeholder="minbutik.myshopify.com"
          disabled={pending}
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="access_token">Admin API Access Token</Label>
        <Input
          id="access_token"
          name="access_token"
          type="password"
          placeholder="shpat_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
          disabled={pending}
          required
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button
        type="submit"
        disabled={pending}
        className="w-full bg-[#96bf48] text-white hover:bg-[#96bf48]/90"
      >
        {pending ? "Ansluter och importerar..." : "Anslut Shopify"}
      </Button>

      <div className="rounded-lg border bg-muted/30 p-4 text-xs text-muted-foreground space-y-1.5">
        <p className="font-semibold text-foreground">Hur du hämtar din access token:</p>
        <ol className="list-decimal list-inside space-y-1">
          <li>Gå till din Shopify-admin → <span className="font-medium">Inställningar</span></li>
          <li>Klicka på <span className="font-medium">Appar och försäljningskanaler</span></li>
          <li>Klicka på <span className="font-medium">Utveckla appar</span> → <span className="font-medium">Skapa en app</span></li>
          <li>Ge appen ett namn (t.ex. &quot;Nordmark&quot;)</li>
          <li>Under <span className="font-medium">Admin API-behörigheter</span>, aktivera:<br />
            <span className="font-mono">read_products, read_inventory, read_locations, write_inventory</span>
          </li>
          <li>Klicka <span className="font-medium">Installera app</span></li>
          <li>Kopiera <span className="font-medium">Admin API-åtkomsttoken</span> och klistra in ovan</li>
        </ol>
      </div>
    </form>
  );
}
