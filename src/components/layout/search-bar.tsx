"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useState } from "react";
import { VisualSearchButton } from "./visual-search-dialog";

export function SearchBar({ className }: { className?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(searchParams.get("q") ?? "");

  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (!value.trim()) return;
        router.push(`/search?q=${encodeURIComponent(value.trim())}`);
      }}
    >
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          name="q"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Sök kläder, märken, kategorier…"
          className="h-10 w-full rounded-full border border-input bg-secondary/60 pl-10 pr-10 text-sm placeholder:text-muted-foreground focus:bg-background focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2">
          <VisualSearchButton />
        </div>
      </div>
    </form>
  );
}
