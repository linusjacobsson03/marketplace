import Link from "next/link";
import { cn } from "@/lib/utils";

const TABS: { param: string | null; label: string }[] = [
  { param: null, label: "Alla" },
  { param: "pending", label: "Väntar betalning" },
  { param: "paid", label: "Packas" },
  { param: "fulfilled", label: "Klara" },
  { param: "cancelled", label: "Avbrutna" },
];

export function OrderFilterTabs({ active }: { active: string | null }) {
  return (
    <div className="flex flex-wrap gap-2">
      {TABS.map(({ param, label }) => {
        const href = param ? `/business/orders?status=${param}` : "/business/orders";
        const isActive = (active ?? null) === (param ?? null);
        return (
          <Link
            key={label}
            href={href}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm transition-colors",
              isActive
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-muted-foreground hover:border-foreground hover:text-foreground",
            )}
          >
            {label}
          </Link>
        );
      })}
    </div>
  );
}
