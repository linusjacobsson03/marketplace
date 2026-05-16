import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Konto avstängt" };

export default function BlockedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-destructive">Konto avstängt</p>
      <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight">
        Ditt konto har stängts av
      </h1>
      <p className="mt-3 max-w-sm text-sm text-muted-foreground">
        Ditt konto har tillfälligt blockerats av Nordmark. Kontakta oss om du tror att detta är ett
        misstag.
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild variant="outline">
          <Link href="/kundservice">Kontakta support</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/">Till startsidan</Link>
        </Button>
      </div>
    </div>
  );
}
