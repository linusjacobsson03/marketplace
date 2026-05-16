import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { ConnectButton } from "@/app/business/onboarding/connect-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getMerchantForUser } from "@/lib/auth";
import { stripe } from "@/lib/stripe";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata = { title: "Utbetalningar" };

export default async function PayoutsPage() {
  const merchant = await getMerchantForUser();
  if (!merchant) return null;

  let payouts: Array<{ id: string; amount: number; currency: string; status: string; arrival_date: number; created: number }> = [];
  let balance: { available: number; pending: number; currency: string } | null = null;
  let dashboardUrl: string | null = null;

  if (merchant.stripe_account_id) {
    try {
      const [bal, list, login] = await Promise.all([
        stripe.balance.retrieve({ stripeAccount: merchant.stripe_account_id }),
        stripe.payouts.list({ limit: 20 }, { stripeAccount: merchant.stripe_account_id }),
        stripe.accounts.createLoginLink(merchant.stripe_account_id),
      ]);
      const sek = bal.available.find((b) => b.currency === "sek") ?? bal.available[0];
      const pendingSek = bal.pending.find((b) => b.currency === "sek") ?? bal.pending[0];
      balance = sek
        ? { available: sek.amount / 100, pending: (pendingSek?.amount ?? 0) / 100, currency: (sek.currency ?? "sek").toUpperCase() }
        : null;
      payouts = list.data.map((p) => ({
        id: p.id,
        amount: p.amount / 100,
        currency: p.currency.toUpperCase(),
        status: p.status,
        arrival_date: p.arrival_date,
        created: p.created,
      }));
      dashboardUrl = login.url;
    } catch (err) {
      console.error("[payouts]", err);
    }
  }

  return (
    <div className="space-y-6">
      {!merchant.onboarding_complete ? (
        <Card className="border-amber-200 bg-amber-50/50">
          <CardHeader>
            <CardTitle className="text-base">Anslut Stripe för utbetalningar</CardTitle>
            <CardDescription>
              Gör detta när du är redo att ta emot betalningar. Efter Stripe tar du dig tillbaka hit. Krävs innan
              kunder kan betala i kassan till din butik.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ConnectButton hasAccount={!!merchant.stripe_account_id} />
          </CardContent>
        </Card>
      ) : null}

      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Utbetalningar</h1>
          <p className="mt-1 text-sm text-muted-foreground">Pengarna går automatiskt från Stripe till ditt bankkonto.</p>
        </div>
        {dashboardUrl ? (
          <Button asChild variant="outline">
            <Link href={dashboardUrl} target="_blank" rel="noreferrer">
              Öppna Stripe-dashboard <ExternalLink className="h-4 w-4" />
            </Link>
          </Button>
        ) : null}
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tillgängligt saldo</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-3xl font-semibold">
              {balance ? formatPrice(balance.available, balance.currency) : "—"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Klart för utbetalning</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Väntande</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-3xl font-semibold">
              {balance ? formatPrice(balance.pending, balance.currency) : "—"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Under behandling hos Stripe</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Senaste utbetalningar</CardTitle>
        </CardHeader>
        <CardContent>
          {payouts.length > 0 ? (
            <div className="overflow-hidden rounded-md border">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2">Datum</th>
                    <th className="px-4 py-2">Status</th>
                    <th className="px-4 py-2 text-right">Belopp</th>
                  </tr>
                </thead>
                <tbody>
                  {payouts.map((p) => (
                    <tr key={p.id} className="border-t">
                      <td className="px-4 py-3">{formatDate(new Date(p.created * 1000))}</td>
                      <td className="px-4 py-3 capitalize">{p.status}</td>
                      <td className="px-4 py-3 text-right font-medium">{formatPrice(p.amount, p.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">Inga utbetalningar än.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
