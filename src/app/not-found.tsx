import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">404</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-5xl">Sidan kunde inte hittas</h1>
      <p className="mt-3 max-w-md text-sm text-muted-foreground">
        Länken kan vara felaktig eller så har produkten tagits bort.
      </p>
      <Button asChild size="lg" className="mt-6">
        <Link href="/">Till startsidan</Link>
      </Button>
    </div>
  );
}
