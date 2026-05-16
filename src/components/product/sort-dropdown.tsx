"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const options = [
  { value: "newest", label: "Senast först" },
  { value: "price_asc", label: "Pris: lågt till högt" },
  { value: "price_desc", label: "Pris: högt till lågt" },
];

export function SortDropdown() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const current = searchParams.get("sort") ?? "newest";

  return (
    <Select
      value={current}
      onValueChange={(v) => {
        const sp = new URLSearchParams(searchParams);
        sp.set("sort", v);
        router.push(`?${sp.toString()}`, { scroll: false });
      }}
    >
      <SelectTrigger className="h-10 w-48">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
