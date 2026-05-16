"use client";

import { useActionState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateCompanySettings, type CompanySettingsState } from "./actions";

const initial: CompanySettingsState = {};

type InitialValues = {
  company_name: string | null;
  org_number: string | null;
  vat_number: string | null;
  full_name: string | null;
  phone: string | null;
  billing_email: string | null;
  billing_address: {
    line1?: string | null;
    line2?: string | null;
    postal_code?: string | null;
    city?: string | null;
    country?: string | null;
  } | null;
};

export function CompanyForm({ values }: { values: InitialValues }) {
  const [state, formAction, pending] = useActionState(updateCompanySettings, initial);
  useEffect(() => {
    if (state.ok) toast.success("Företagsuppgifter sparade");
  }, [state]);

  const addr = values.billing_address ?? {};

  return (
    <form action={formAction} className="space-y-5">
      <section className="rounded-xl border bg-card p-5">
        <h2 className="font-display text-base font-semibold">Företag</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="company_name">Företagsnamn</Label>
            <Input id="company_name" name="company_name" defaultValue={values.company_name ?? ""} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="org_number">Org.nr</Label>
            <Input id="org_number" name="org_number" defaultValue={values.org_number ?? ""} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vat_number">Moms-nr</Label>
            <Input id="vat_number" name="vat_number" defaultValue={values.vat_number ?? ""} />
          </div>
        </div>
      </section>

      <section className="rounded-xl border bg-card p-5">
        <h2 className="font-display text-base font-semibold">Kontakt</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="full_name">Kontaktperson</Label>
            <Input id="full_name" name="full_name" defaultValue={values.full_name ?? ""} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Telefon</Label>
            <Input id="phone" name="phone" defaultValue={values.phone ?? ""} />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="billing_email">Fakturamejl</Label>
            <Input id="billing_email" name="billing_email" type="email" defaultValue={values.billing_email ?? ""} />
          </div>
        </div>
      </section>

      <section className="rounded-xl border bg-card p-5">
        <h2 className="font-display text-base font-semibold">Fakturaadress</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-6">
          <div className="space-y-2 md:col-span-6">
            <Label htmlFor="billing_line1">Adress</Label>
            <Input id="billing_line1" name="billing_line1" defaultValue={addr.line1 ?? ""} />
          </div>
          <div className="space-y-2 md:col-span-6">
            <Label htmlFor="billing_line2">Adressrad 2 (valfritt)</Label>
            <Input id="billing_line2" name="billing_line2" defaultValue={addr.line2 ?? ""} />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="billing_postal">Postnummer</Label>
            <Input id="billing_postal" name="billing_postal" defaultValue={addr.postal_code ?? ""} />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="billing_city">Ort</Label>
            <Input id="billing_city" name="billing_city" defaultValue={addr.city ?? ""} />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="billing_country">Land</Label>
            <Input id="billing_country" name="billing_country" defaultValue={addr.country ?? "SE"} />
          </div>
        </div>
      </section>

      {state?.error ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : null}
          Spara
        </Button>
      </div>
    </form>
  );
}
