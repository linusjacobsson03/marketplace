"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";

export type ShippingRate = {
  carrier: "postnord" | "dhl";
  service: string;
  estimatedKr: number;
  recommended: boolean;
};

// Rule-based rate table based on public price tiers (Swedish domestic)
const POSTNORD_RATES: [number, number][] = [
  [1000, 79],
  [2000, 99],
  [5000, 129],
  [10000, 179],
  [20000, 249],
];

const DHL_RATES: [number, number][] = [
  [1000, 99],
  [2000, 119],
  [5000, 149],
  [10000, 159],
  [20000, 209],
];

function estimateRate(table: [number, number][], weightGrams: number): number {
  for (const [maxWeight, price] of table) {
    if (weightGrams <= maxWeight) return price;
  }
  return table[table.length - 1][1] + Math.ceil((weightGrams - 20000) / 5000) * 40;
}

export async function getCarrierRatesAction(weightGrams: number): Promise<ShippingRate[]> {
  const pn = estimateRate(POSTNORD_RATES, weightGrams);
  const dhl = estimateRate(DHL_RATES, weightGrams);
  return [
    {
      carrier: "postnord",
      service: "PostNord Paket",
      estimatedKr: pn,
      recommended: pn <= dhl,
    },
    {
      carrier: "dhl",
      service: "DHL Paket",
      estimatedKr: dhl,
      recommended: dhl < pn,
    },
  ];
}

function generateTrackingNumber(carrier: "postnord" | "dhl"): string {
  const ts = Date.now().toString().slice(-10);
  const rand = Math.floor(Math.random() * 1000).toString().padStart(3, "0");
  return carrier === "postnord" ? `SE${ts}${rand}` : `JD${ts}${rand}`;
}

function buildLabelHtml(opts: {
  carrier: "postnord" | "dhl";
  trackingNumber: string;
  weightGrams: number;
  recipient: {
    name: string;
    line1: string;
    line2?: string;
    postalCode: string;
    city: string;
    country: string;
  };
  sender: {
    name: string;
    street: string;
    postalCode: string;
    city: string;
    country: string;
  };
  demoMode: boolean;
}): string {
  const carrierLabel = opts.carrier === "postnord" ? "POSTNORD PAKET" : "DHL PAKET";
  const weightKg = (opts.weightGrams / 1000).toFixed(2);

  return `<!DOCTYPE html>
<html lang="sv">
<head>
<meta charset="UTF-8">
<title>Fraktsedel ${opts.trackingNumber}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: Arial, sans-serif; background: #fff; color: #000; }
  .label {
    width: 148mm; min-height: 105mm; padding: 8mm;
    border: 2px solid #000; margin: 10mm auto;
    display: flex; flex-direction: column; gap: 4mm;
  }
  .carrier { font-size: 18pt; font-weight: 900; letter-spacing: 1px; border-bottom: 2px solid #000; padding-bottom: 3mm; }
  .section-label { font-size: 7pt; font-weight: bold; text-transform: uppercase; color: #555; margin-bottom: 1mm; }
  .recipient-name { font-size: 14pt; font-weight: bold; }
  .recipient-addr { font-size: 11pt; line-height: 1.4; }
  .sender { font-size: 8pt; color: #444; border-top: 1px solid #ccc; padding-top: 2mm; }
  .barcode-area { text-align: center; padding: 3mm 0; border-top: 1px solid #ccc; border-bottom: 1px solid #ccc; }
  .barcode-bars { font-size: 36pt; letter-spacing: -1px; color: #000; }
  .tracking { font-size: 10pt; font-weight: bold; letter-spacing: 2px; margin-top: 1mm; }
  .meta { font-size: 8pt; color: #555; display: flex; justify-content: space-between; }
  .demo-badge {
    background: #fef3c7; border: 1px solid #f59e0b; color: #92400e;
    padding: 2mm 4mm; font-size: 8pt; font-weight: bold; text-align: center;
    border-radius: 2px;
  }
  @media print {
    body { margin: 0; }
    .no-print { display: none !important; }
    .label { margin: 0; border: 2px solid #000; width: 100%; }
  }
</style>
</head>
<body>
<div class="no-print" style="background:#f1f5f9;padding:12px;text-align:center;font-family:Arial;font-size:13px;">
  <button onclick="window.print()" style="background:#0f172a;color:#fff;border:none;padding:8px 20px;border-radius:6px;cursor:pointer;font-size:13px;">
    Skriv ut etikett
  </button>
</div>
<div class="label">
  <div class="carrier">${carrierLabel}</div>
  ${opts.demoMode ? `<div class="demo-badge">DEMO-ETIKETT — EJ GILTIG FÖR LEVERANS</div>` : ""}
  <div>
    <div class="section-label">Till</div>
    <div class="recipient-name">${opts.recipient.name}</div>
    <div class="recipient-addr">
      ${opts.recipient.line1}${opts.recipient.line2 ? `, ${opts.recipient.line2}` : ""}<br>
      ${opts.recipient.postalCode} ${opts.recipient.city}<br>
      ${opts.recipient.country}
    </div>
  </div>
  <div class="barcode-area">
    <div class="barcode-bars">||||| ||| |||| ||||| ||</div>
    <div class="tracking">${opts.trackingNumber}</div>
  </div>
  <div class="meta">
    <span>Vikt: ${weightKg} kg</span>
    <span>${new Date().toLocaleDateString("sv-SE")}</span>
  </div>
  <div class="sender">
    <strong>Från:</strong> ${opts.sender.name} · ${opts.sender.street} · ${opts.sender.postalCode} ${opts.sender.city} · ${opts.sender.country}
  </div>
</div>
</body>
</html>`;
}

export type CreateLabelResult =
  | { trackingNumber: string; labelId: string; demoMode: boolean }
  | { error: string };

export async function createShippingLabelAction(
  orderId: string,
  opts: {
    carrier: "postnord" | "dhl";
    weightGrams: number;
    lengthCm?: number;
    widthCm?: number;
    heightCm?: number;
  },
): Promise<CreateLabelResult> {
  const merchant = await getMerchantForUser();
  if (!merchant) return { error: "Inte inloggad" };

  const supabase = await createClient();

  // Verify merchant owns this order
  const { data: order } = await supabase
    .from("orders")
    .select("id, status, shipping_address, packed_at")
    .eq("id", orderId)
    .eq("merchant_id", merchant.id)
    .maybeSingle();

  if (!order) return { error: "Order hittades inte" };
  if (order.status !== "paid") return { error: "Ordern är inte betald" };

  const m = merchant as unknown as Record<string, string | null>;
  if (!m.sender_street || !m.sender_city || !m.sender_postal_code) {
    return { error: "Avsändaradress saknas — gå till Inställningar och fyll i fraktadress" };
  }

  const ship = (order.shipping_address ?? {}) as Record<string, string>;
  const recipient = {
    name: ship.name ?? ship.recipient ?? "Okänd",
    line1: ship.line1 ?? ship.address_line1 ?? "",
    line2: ship.line2 ?? ship.address_line2 ?? "",
    postalCode: ship.postal_code ?? ship.zip ?? "",
    city: ship.city ?? "",
    country: ship.country ?? "SE",
  };

  const sender = {
    name: m.sender_name ?? merchant.store_name,
    street: m.sender_street!,
    postalCode: m.sender_postal_code!,
    city: m.sender_city!,
    country: m.sender_country ?? "SE",
  };

  let trackingNumber: string;
  let labelPdfBase64: string | null = null;
  let demoMode = true;

  // Try real API if credentials are set
  if (opts.carrier === "postnord" && process.env.POSTNORD_API_KEY) {
    try {
      const payload = {
        shipment: {
          sender: { nameAndAddress: { name: sender.name, streetName: sender.street, city: sender.city, countryCode: sender.country, zipCode: sender.postalCode } },
          receiver: { nameAndAddress: { name: recipient.name, streetName: recipient.line1, city: recipient.city, countryCode: recipient.country, zipCode: recipient.postalCode } },
          parcels: [{ weight: { value: opts.weightGrams / 1000, unit: "kg" } }],
          service: { code: "P28" },
        },
      };
      const res = await fetch("https://api2.postnord.com/rest/shipment/v5/shipments", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": process.env.POSTNORD_API_KEY },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        trackingNumber = data.result?.shipments?.[0]?.parcelData?.[0]?.parcelNumber ?? generateTrackingNumber("postnord");
        labelPdfBase64 = data.result?.shipments?.[0]?.labelData ?? null;
        demoMode = false;
      } else {
        trackingNumber = generateTrackingNumber(opts.carrier);
      }
    } catch {
      trackingNumber = generateTrackingNumber(opts.carrier);
    }
  } else if (opts.carrier === "dhl" && process.env.DHL_API_KEY && process.env.DHL_ACCOUNT_NUMBER) {
    try {
      const payload = {
        plannedShippingDateAndTime: new Date().toISOString().slice(0, 19),
        pickup: { isRequested: false },
        productCode: "V01DHL",
        accounts: [{ typeCode: "shipper", number: process.env.DHL_ACCOUNT_NUMBER }],
        shipper: { name: sender.name, addressLine1: sender.street, postalCode: sender.postalCode, cityName: sender.city, countryCode: sender.country, email: "" },
        recipient: { name: recipient.name, addressLine1: recipient.line1, postalCode: recipient.postalCode, cityName: recipient.city, countryCode: recipient.country },
        content: { packages: [{ weight: opts.weightGrams / 1000, dimensions: { length: opts.lengthCm ?? 30, width: opts.widthCm ?? 20, height: opts.heightCm ?? 10 } }], description: "Varor", incoterm: "DAP" },
        outputImageProperties: { printerDPI: 300, encodingFormat: "pdf", imageOptions: [{ typeCode: "label", templateName: "ECOM26_84_001", isRequested: true }] },
      };
      const res = await fetch("https://express.api.dhl.com/mydhlapi/shipments", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Basic " + Buffer.from(`${process.env.DHL_API_KEY}:${process.env.DHL_API_SECRET}`).toString("base64") },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        trackingNumber = data.shipmentTrackingNumber ?? generateTrackingNumber("dhl");
        const img = data.documents?.find((d: { typeCode: string }) => d.typeCode === "label");
        labelPdfBase64 = img?.content ?? null;
        demoMode = false;
      } else {
        trackingNumber = generateTrackingNumber(opts.carrier);
      }
    } catch {
      trackingNumber = generateTrackingNumber(opts.carrier);
    }
  } else {
    trackingNumber = generateTrackingNumber(opts.carrier);
  }

  const labelHtml = buildLabelHtml({ carrier: opts.carrier, trackingNumber, weightGrams: opts.weightGrams, recipient, sender, demoMode });

  // Insert label record
  const { data: label, error: labelErr } = await supabase
    .from("shipping_labels")
    .insert({
      order_id: orderId,
      carrier: opts.carrier,
      tracking_number: trackingNumber,
      weight_grams: opts.weightGrams,
      package_length_cm: opts.lengthCm ?? null,
      package_width_cm: opts.widthCm ?? null,
      package_height_cm: opts.heightCm ?? null,
      label_html: labelHtml,
      label_pdf_base64: labelPdfBase64,
      demo_mode: demoMode,
    })
    .select("id")
    .single();

  if (labelErr || !label) return { error: "Kunde inte spara fraktsedel" };

  // Update order with tracking info and pack timestamp if not already set
  await supabase
    .from("orders")
    .update({
      tracking_number: trackingNumber,
      carrier: opts.carrier,
      label_id: label.id,
      ...(order.packed_at ? {} : { packed_at: new Date().toISOString() }),
    })
    .eq("id", orderId);

  revalidatePath("/business/orders/" + orderId);

  return { trackingNumber, labelId: label.id, demoMode };
}
