"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Pagination({ total, perPage = 24 }: { total: number; perPage?: number }) {
  const searchParams = useSearchParams();
  const page = Number(searchParams.get("page") ?? 1);
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  if (totalPages <= 1) return null;

  function urlFor(p: number) {
    const sp = new URLSearchParams(searchParams);
    sp.set("page", String(p));
    return `?${sp.toString()}`;
  }

  return (
    <nav className="flex items-center justify-center gap-2 py-10" aria-label="Sidnavigering">
      <Button asChild variant="outline" size="icon" disabled={page <= 1} aria-label="Föregående sida">
        <Link href={urlFor(Math.max(1, page - 1))}>
          <ChevronLeft className="h-4 w-4" />
        </Link>
      </Button>
      <span className="px-3 text-sm text-muted-foreground">
        Sida {page} av {totalPages}
      </span>
      <Button asChild variant="outline" size="icon" disabled={page >= totalPages} aria-label="Nästa sida">
        <Link href={urlFor(Math.min(totalPages, page + 1))}>
          <ChevronRight className="h-4 w-4" />
        </Link>
      </Button>
    </nav>
  );
}
