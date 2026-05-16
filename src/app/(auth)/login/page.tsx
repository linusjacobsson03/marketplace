import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata = { title: "Logga in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const { redirect } = await searchParams;
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight">Välkommen tillbaka</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Logga in för att se dina ordrar och favoriter, eller hantera din butik.
      </p>
      <div className="mt-8">
        <LoginForm redirectTo={redirect} />
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        Inget konto?{" "}
        <Link href="/register" className="font-medium text-foreground underline-offset-4 hover:underline">
          Skapa konto
        </Link>
      </p>
    </div>
  );
}
