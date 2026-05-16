"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  company_name: z.string().min(2, "Företagsnamn krävs"),
  org_number: z.string().min(4, "Organisationsnummer krävs"),
  vat_number: z.string().optional().nullable(),
  full_name: z.string().min(1).optional(),
  phone: z.string().optional().nullable(),
  billing_email: z.string().email("Ogiltig e-post").optional().nullable(),
  billing_line1: z.string().optional().nullable(),
  billing_line2: z.string().optional().nullable(),
  billing_postal: z.string().optional().nullable(),
  billing_city: z.string().optional().nullable(),
  billing_country: z.string().optional().nullable(),
});

export type CompanySettingsState = { ok?: boolean; error?: string };

export async function updateCompanySettings(
  _prev: CompanySettingsState,
  formData: FormData,
): Promise<CompanySettingsState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Inte inloggad" };

  const parsed = schema.safeParse({
    company_name: formData.get("company_name"),
    org_number: formData.get("org_number"),
    vat_number: (formData.get("vat_number") as string) || null,
    full_name: (formData.get("full_name") as string) || undefined,
    phone: (formData.get("phone") as string) || null,
    billing_email: (formData.get("billing_email") as string) || null,
    billing_line1: (formData.get("billing_line1") as string) || null,
    billing_line2: (formData.get("billing_line2") as string) || null,
    billing_postal: (formData.get("billing_postal") as string) || null,
    billing_city: (formData.get("billing_city") as string) || null,
    billing_country: (formData.get("billing_country") as string) || null,
  });
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const { data: current } = await supabase
    .from("profiles")
    .select("wholesale_status")
    .eq("id", user.id)
    .maybeSingle();

  const update: Record<string, unknown> = {
    full_name: parsed.data.full_name,
    phone: parsed.data.phone,
    company_name: parsed.data.company_name,
    org_number: parsed.data.org_number,
    vat_number: parsed.data.vat_number,
    billing_email: parsed.data.billing_email,
    billing_address: {
      line1: parsed.data.billing_line1,
      line2: parsed.data.billing_line2,
      postal_code: parsed.data.billing_postal,
      city: parsed.data.billing_city,
      country: parsed.data.billing_country,
    },
  };

  // Om användaren ännu inte ansökt så promota till "pending"
  if (current?.wholesale_status === "none") {
    update.wholesale_status = "pending";
    update.account_type = "wholesale";
  }

  const { error } = await supabase.from("profiles").update(update).eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/foretag");
  return { ok: true };
}
