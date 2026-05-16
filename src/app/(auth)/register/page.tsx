import Link from "next/link";
import { SignupForm } from "./signup-form";

export const metadata = { title: "Skapa konto" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ as?: string }>;
}) {
  const { as } = await searchParams;
  const initialAccountKind: "customer" | "merchant" =
    as === "merchant" || as === "wholesale" ? "merchant" : "customer";

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight">Skapa konto</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Välj köpare (privat) eller säljare (företag) och kom igång på några minuter.
      </p>
      <div className="mt-8">
        <SignupForm initialAccountKind={initialAccountKind} />
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        Har du redan ett konto?{" "}
        <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
          Logga in
        </Link>
      </p>
    </div>
  );
}
