import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SettingsForm } from "./settings-form";
import { getMerchantForUser } from "@/lib/auth";
import type { Merchant } from "@/lib/supabase/types";

export const metadata = { title: "Inställningar" };

export default async function MerchantSettingsPage() {
  const merchant = await getMerchantForUser();
  if (!merchant) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Inställningar</h1>
        <p className="mt-1 text-sm text-muted-foreground">Butiksprofil, storefront och SEO.</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Butiksprofil</CardTitle>
        </CardHeader>
        <CardContent>
          <SettingsForm merchant={merchant as Merchant} />
        </CardContent>
      </Card>
    </div>
  );
}
