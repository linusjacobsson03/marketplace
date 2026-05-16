import { getProfile } from "@/lib/auth";
import { CompanyForm } from "./company-form";

export const metadata = { title: "Företagsuppgifter" };

export default async function CompanySettingsPage() {
  const profile = await getProfile();
  if (!profile) return null;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Företagsuppgifter</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Dessa uppgifter används för fakturering och B2B-granskning.
        </p>
      </header>
      <CompanyForm
        values={{
          company_name: profile.company_name,
          org_number: profile.org_number,
          vat_number: profile.vat_number,
          full_name: profile.full_name,
          phone: profile.phone,
          billing_email: profile.billing_email,
          billing_address: (profile.billing_address as unknown as
            | {
                line1?: string | null;
                line2?: string | null;
                postal_code?: string | null;
                city?: string | null;
                country?: string | null;
              }
            | null) ?? null,
        }}
      />
    </div>
  );
}
