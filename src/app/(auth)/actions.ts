"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const loginSchema = z.object({
  email: z.string().email("Ange en giltig e-postadress"),
  password: z.string().min(6, "Minst 6 tecken"),
  redirectTo: z.string().optional(),
});

export type ActionState = { error?: string; ok?: boolean };

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    redirectTo: formData.get("redirectTo") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) return { error: "Fel e-post eller lösenord" };

  revalidatePath("/", "layout");

  const explicit = parsed.data.redirectTo?.trim();
  if (explicit) {
    redirect(explicit);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role === "merchant") {
      redirect("/business/dashboard");
    }
  }

  redirect("/");
}

const signupSchema = z.object({
  email: z.string().email("Ange en giltig e-postadress"),
  password: z.string().min(6, "Lösenordet måste vara minst 6 tecken"),
  fullName: z.string().min(1, "Ange ditt namn"),
  accountKind: z.enum(["customer", "merchant"]).default("customer"),
  companyName: z.string().optional(),
  orgNumber: z.string().optional(),
  vatNumber: z.string().optional(),
});

export async function signupAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = signupSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    fullName: formData.get("fullName"),
    accountKind: formData.get("accountKind") || "customer",
    companyName: formData.get("companyName") || undefined,
    orgNumber: formData.get("orgNumber") || undefined,
    vatNumber: formData.get("vatNumber") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  if (parsed.data.accountKind === "merchant") {
    if (!parsed.data.companyName?.trim()) return { error: "Företagsnamn krävs för säljarkonto" };
    if (!parsed.data.orgNumber?.trim()) return { error: "Organisationsnummer krävs för säljarkonto" };
  }

  const role = parsed.data.accountKind === "merchant" ? "merchant" : "customer";

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.fullName,
        role,
        account_type: "customer",
        company_name: parsed.data.companyName,
        org_number: parsed.data.orgNumber,
        vat_number: parsed.data.vatNumber,
      },
    },
  });
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  if (role === "merchant") redirect("/business/onboarding");
  redirect("/");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
