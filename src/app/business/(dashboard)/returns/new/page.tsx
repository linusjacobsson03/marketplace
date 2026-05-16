import Link from "next/link";
import { createReturnRequestAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const metadata = { title: "Ny retur" };

export default async function NewReturnPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const err = sp.error ? decodeURIComponent(sp.error) : null;

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <Link href="/business/returns" className="text-sm text-muted-foreground hover:text-foreground">
        ← Tillbaka
      </Link>
      <h1 className="font-display text-3xl font-semibold tracking-tight">Ny retur</h1>
      {err ? (
        <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Koppla till order</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createReturnRequestAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="order_id">Order-ID (UUID)</Label>
              <Input id="order_id" name="order_id" placeholder="Klistra in fullständigt order-id" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reason">Orsak / kommentar</Label>
              <Textarea id="reason" name="reason" rows={4} placeholder="Vad gäller returen?" />
            </div>
            <Button type="submit">Skapa ärende</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
