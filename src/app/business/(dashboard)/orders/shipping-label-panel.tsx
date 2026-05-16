"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle, ExternalLink, Package, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createShippingLabelAction, getCarrierRatesAction, type ShippingRate } from "./shipping-actions";
import { markFulfilledAction } from "./actions";

type ExistingLabel = {
  trackingNumber: string;
  carrier: string;
  labelId: string;
  demoMode: boolean;
};

type Props = {
  orderId: string;
  defaultWeightGrams?: number;
  defaultLengthCm?: number;
  defaultWidthCm?: number;
  defaultHeightCm?: number;
  senderConfigured: boolean;
  existingLabel?: ExistingLabel | null;
};

export function ShippingLabelPanel({
  orderId,
  defaultWeightGrams,
  defaultLengthCm,
  defaultWidthCm,
  defaultHeightCm,
  senderConfigured,
  existingLabel,
}: Props) {
  const [weightGrams, setWeightGrams] = useState(defaultWeightGrams ?? 500);
  const [lengthCm, setLengthCm] = useState(defaultLengthCm ?? 0);
  const [widthCm, setWidthCm] = useState(defaultWidthCm ?? 0);
  const [heightCm, setHeightCm] = useState(defaultHeightCm ?? 0);
  const [carrier, setCarrier] = useState<"postnord" | "dhl">("postnord");
  const [rates, setRates] = useState<ShippingRate[]>([]);
  const [result, setResult] = useState<ExistingLabel | null>(existingLabel ?? null);
  const [pending, start] = useTransition();
  const [fulfilling, startFulfill] = useTransition();

  useEffect(() => {
    getCarrierRatesAction(weightGrams).then((r) => {
      setRates(r);
      const recommended = r.find((x) => x.recommended);
      if (recommended) setCarrier(recommended.carrier);
    });
  }, [weightGrams]);

  function handleCreate() {
    if (!senderConfigured) return;
    start(async () => {
      const res = await createShippingLabelAction(orderId, {
        carrier,
        weightGrams,
        lengthCm: lengthCm || undefined,
        widthCm: widthCm || undefined,
        heightCm: heightCm || undefined,
      });
      if ("error" in res) {
        toast.error(res.error);
      } else {
        setResult({ trackingNumber: res.trackingNumber, carrier, labelId: res.labelId, demoMode: res.demoMode });
        toast.success("Fraktsedel skapad!");
      }
    });
  }

  function handleFulfill() {
    startFulfill(async () => {
      await markFulfilledAction(orderId);
      toast.success("Order avslutad");
    });
  }

  if (result) {
    const carrierName = result.carrier === "postnord" ? "PostNord" : "DHL";
    return (
      <div className="rounded-xl border bg-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <CheckCircle className="h-5 w-5 text-green-600" />
          <h3 className="font-semibold">Fraktsedel skapad</h3>
        </div>
        <div className="text-sm space-y-1">
          <p>
            <span className="text-muted-foreground">Spårningsnummer:</span>{" "}
            <span className="font-mono font-semibold">{result.trackingNumber}</span>{" "}
            <span className="text-xs text-muted-foreground">({carrierName})</span>
          </p>
          {result.demoMode && (
            <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-700">
              Demo-etikett — lägg till en riktig API-nyckel (POSTNORD_API_KEY / DHL_API_KEY) för officiella fraktsedlar.
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/business/orders/${orderId}/label`} target="_blank">
              <ExternalLink className="mr-1.5 h-4 w-4" />
              Öppna &amp; skriv ut etikett
            </Link>
          </Button>
          <Button size="sm" disabled={fulfilling} onClick={handleFulfill}>
            {fulfilling ? "…" : "Markera som inlämnad &amp; avsluta"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card p-5 space-y-5">
      <div className="flex items-center gap-2">
        <Package className="h-5 w-5 text-muted-foreground" />
        <h3 className="font-semibold">Skapa fraktsedel</h3>
      </div>

      {!senderConfigured && (
        <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-700">
          Avsändaradress saknas.{" "}
          <Link href="/business/settings" className="underline font-medium">
            Gå till Inställningar
          </Link>{" "}
          och fyll i fraktadress.
        </p>
      )}

      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Paketuppgifter</p>
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="space-y-1">
            <Label htmlFor="weight" className="text-xs">Vikt (g)</Label>
            <Input
              id="weight"
              type="number"
              min={1}
              value={weightGrams}
              onChange={(e) => setWeightGrams(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="length" className="text-xs">Längd (cm)</Label>
            <Input id="length" type="number" min={0} step={0.1} value={lengthCm || ""} onChange={(e) => setLengthCm(Number(e.target.value))} placeholder="—" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="width" className="text-xs">Bredd (cm)</Label>
            <Input id="width" type="number" min={0} step={0.1} value={widthCm || ""} onChange={(e) => setWidthCm(Number(e.target.value))} placeholder="—" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="height" className="text-xs">Höjd (cm)</Label>
            <Input id="height" type="number" min={0} step={0.1} value={heightCm || ""} onChange={(e) => setHeightCm(Number(e.target.value))} placeholder="—" />
          </div>
        </div>
      </div>

      {rates.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Välj transportör</p>
          <div className="space-y-2">
            {rates.map((r) => (
              <label
                key={r.carrier}
                className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors ${carrier === r.carrier ? "border-foreground bg-secondary/40" : "hover:bg-secondary/20"}`}
              >
                <input
                  type="radio"
                  name="carrier"
                  value={r.carrier}
                  checked={carrier === r.carrier}
                  onChange={() => setCarrier(r.carrier)}
                  className="accent-foreground"
                />
                <div className="flex-1">
                  <span className="font-medium text-sm">{r.service}</span>
                  <span className="ml-2 text-sm text-muted-foreground">~{r.estimatedKr} kr</span>
                </div>
                {r.recommended && (
                  <span className="flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700">
                    <Star className="h-3 w-3" />
                    Rekommenderas
                  </span>
                )}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Priser är uppskattningar baserat på vikt. Slutpris beror på ditt transportörsavtal.</p>
        </div>
      )}

      <div className="flex justify-end">
        <Button onClick={handleCreate} disabled={pending || !senderConfigured}>
          {pending ? "Skapar…" : "Skapa fraktsedel"}
        </Button>
      </div>
    </div>
  );
}
