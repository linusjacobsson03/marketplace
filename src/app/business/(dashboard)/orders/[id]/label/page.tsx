import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: `Fraktsedel · Order ${id.slice(0, 8)}` };
}

export default async function LabelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const merchant = await getMerchantForUser();
  if (!merchant) notFound();

  const supabase = await createClient();

  // Verify merchant owns the order and fetch the label
  const { data: order } = await supabase
    .from("orders")
    .select("id, label_id")
    .eq("id", id)
    .eq("merchant_id", merchant.id)
    .maybeSingle();

  if (!order?.label_id) notFound();

  const { data: label } = await supabase
    .from("shipping_labels")
    .select("label_html, label_pdf_base64, tracking_number, carrier, demo_mode")
    .eq("id", order.label_id)
    .maybeSingle();

  if (!label) notFound();

  // If we have a real PDF, redirect to a data URL or render it
  if (label.label_pdf_base64) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6">
        <p className="text-sm text-muted-foreground">Fraktsedel: {label.tracking_number}</p>
        <iframe
          src={`data:application/pdf;base64,${label.label_pdf_base64}`}
          className="h-[842px] w-[595px] border shadow-md"
          title="Fraktsedel"
        />
      </div>
    );
  }

  // Otherwise render the HTML label directly (it includes its own print styles and button)
  if (label.label_html) {
    return (
      <div
        dangerouslySetInnerHTML={{ __html: label.label_html }}
        style={{ minHeight: "100vh", background: "#fff" }}
      />
    );
  }

  notFound();
}
