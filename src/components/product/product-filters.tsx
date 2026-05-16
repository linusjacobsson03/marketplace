"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition, useState, useEffect } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { cn, formatPrice } from "@/lib/utils";

const sizes = ["XS", "S", "M", "L", "XL", "XXL", "34", "36", "38", "40", "42"];
const colors = [
  { name: "Svart", hex: "#0F172A" },
  { name: "Vit", hex: "#FFFFFF" },
  { name: "Beige", hex: "#D6CDB8" },
  { name: "Brun", hex: "#7A4E2D" },
  { name: "Blå", hex: "#274690" },
  { name: "Grön", hex: "#2F5D3A" },
  { name: "Röd", hex: "#B33A3A" },
  { name: "Rosa", hex: "#E7A4B0" },
  { name: "Grå", hex: "#7E8895" },
];

export function ProductFilters({
  brands = [],
  total,
}: {
  brands?: { id: string; slug: string; name: string }[];
  total: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const minPriceParam = Number(searchParams.get("minPrice") ?? 0);
  const maxPriceParam = Number(searchParams.get("maxPrice") ?? 5000);
  const [priceRange, setPriceRange] = useState<[number, number]>([minPriceParam, maxPriceParam]);

  useEffect(() => {
    setPriceRange([minPriceParam, maxPriceParam]);
  }, [minPriceParam, maxPriceParam]);

  const selectedSizes = (searchParams.get("size") ?? "").split(",").filter(Boolean);
  const selectedColors = (searchParams.get("color") ?? "").split(",").filter(Boolean);
  const selectedBrands = (searchParams.get("brand") ?? "").split(",").filter(Boolean);

  function update(params: Record<string, string | null>) {
    const sp = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(params)) {
      if (v === null || v === "") sp.delete(k);
      else sp.set(k, v);
    }
    sp.delete("page");
    startTransition(() => {
      router.push(`?${sp.toString()}`, { scroll: false });
    });
  }

  function toggle(key: string, value: string, current: string[]) {
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    update({ [key]: next.length ? next.join(",") : null });
  }

  const filterContent = (
    <Accordion type="multiple" defaultValue={["price", "size", "color", "brand"]} className="w-full">
      <AccordionItem value="price">
        <AccordionTrigger>Pris</AccordionTrigger>
        <AccordionContent>
          <div className="px-1 pt-3">
            <Slider
              min={0}
              max={5000}
              step={50}
              value={priceRange}
              onValueChange={(v) => setPriceRange([v[0], v[1]])}
              onValueCommit={(v) => update({ minPrice: String(v[0]), maxPrice: String(v[1]) })}
            />
            <div className="mt-3 flex items-center justify-between text-sm">
              <span>{formatPrice(priceRange[0])}</span>
              <span>{formatPrice(priceRange[1])}</span>
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="size">
        <AccordionTrigger>Storlek</AccordionTrigger>
        <AccordionContent>
          <div className="grid grid-cols-3 gap-2 pt-2">
            {sizes.map((s) => {
              const active = selectedSizes.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggle("size", s, selectedSizes)}
                  className={cn(
                    "h-10 rounded-md border text-sm transition-colors cursor-pointer",
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-input hover:border-foreground",
                  )}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="color">
        <AccordionTrigger>Färg</AccordionTrigger>
        <AccordionContent>
          <div className="grid grid-cols-3 gap-3 pt-2">
            {colors.map((c) => {
              const active = selectedColors.includes(c.name);
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => toggle("color", c.name, selectedColors)}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <span
                    className={cn(
                      "h-6 w-6 rounded-full border",
                      active ? "ring-2 ring-foreground ring-offset-2" : "ring-0",
                    )}
                    style={{ backgroundColor: c.hex }}
                  />
                  <span className="text-sm">{c.name}</span>
                </button>
              );
            })}
          </div>
        </AccordionContent>
      </AccordionItem>

      {brands.length > 0 ? (
        <AccordionItem value="brand">
          <AccordionTrigger>Märke</AccordionTrigger>
          <AccordionContent>
            <div className="space-y-3 pt-2">
              {brands.map((b) => {
                const active = selectedBrands.includes(b.slug);
                return (
                  <label key={b.id} className="flex items-center gap-3 text-sm cursor-pointer">
                    <Checkbox
                      checked={active}
                      onCheckedChange={() => toggle("brand", b.slug, selectedBrands)}
                    />
                    {b.name}
                  </label>
                );
              })}
            </div>
          </AccordionContent>
        </AccordionItem>
      ) : null}
    </Accordion>
  );

  const hasActive = selectedSizes.length || selectedColors.length || selectedBrands.length || minPriceParam > 0 || (maxPriceParam && maxPriceParam < 5000);

  return (
    <>
      <aside className="sticky top-32 hidden h-fit w-64 shrink-0 lg:block" data-pending={isPending}>
        <div className="flex items-center justify-between pb-3">
          <h2 className="text-base font-semibold">Filter</h2>
          {hasActive ? (
            <button
              type="button"
              onClick={() => {
                const sp = new URLSearchParams(searchParams);
                ["size", "color", "brand", "minPrice", "maxPrice"].forEach((k) => sp.delete(k));
                router.push(`?${sp.toString()}`, { scroll: false });
              }}
              className="text-xs text-muted-foreground underline-offset-4 hover:underline cursor-pointer"
            >
              Rensa
            </button>
          ) : null}
        </div>
        {filterContent}
      </aside>

      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline" className="lg:hidden">
            <SlidersHorizontal className="h-4 w-4" /> Filter ({total})
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-full max-w-sm overflow-y-auto p-6">
          <SheetHeader className="px-0">
            <SheetTitle>Filter</SheetTitle>
          </SheetHeader>
          {filterContent}
          {hasActive ? (
            <Button
              variant="outline"
              className="mt-4 w-full"
              onClick={() => {
                const sp = new URLSearchParams(searchParams);
                ["size", "color", "brand", "minPrice", "maxPrice"].forEach((k) => sp.delete(k));
                router.push(`?${sp.toString()}`, { scroll: false });
              }}
            >
              <X className="h-4 w-4" /> Rensa filter
            </Button>
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}
