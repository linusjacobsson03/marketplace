import { FileText } from "lucide-react";

export const metadata = { title: "Fakturor" };

export default function CompanyInvoicesPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Fakturor</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Här hittar du fakturor för dina företagsorder. Kortbetalningar visas under Ordrar.
        </p>
      </header>
      <div className="rounded-xl border bg-card p-10 text-center">
        <FileText className="mx-auto h-10 w-10 text-muted-foreground" />
        <p className="mt-3 text-sm font-medium">Inga fakturor än</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Fakturabetalning för B2B-orders rullas ut i en kommande release.
        </p>
      </div>
    </div>
  );
}
