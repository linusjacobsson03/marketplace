"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createCategoryAction } from "./actions";

const initial = { error: undefined as string | undefined, ok: undefined as boolean | undefined };

type Cat = { id: string; name: string; parent_id: string | null; sort_order?: number };

function buildTree(cats: Cat[]): { id: string; name: string; depth: number }[] {
  const byParent = new Map<string | null, Cat[]>();
  for (const c of cats) {
    const key = c.parent_id ?? null;
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key)!.push(c);
  }
  const result: { id: string; name: string; depth: number }[] = [];
  function visit(parentId: string | null, depth: number) {
    const children = (byParent.get(parentId) ?? []).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    for (const c of children) {
      result.push({ id: c.id, name: c.name, depth });
      visit(c.id, depth + 1);
    }
  }
  visit(null, 0);
  return result;
}

export function CategoryForm({ categories }: { categories: Cat[] }) {
  const [state, formAction, pending] = useActionState(createCategoryAction, initial);
  if (state?.ok) toast.success("Kategori skapad");
  const ordered = buildTree(categories);
  return (
    <form action={formAction} className="mt-4 space-y-3">
      <div className="space-y-2">
        <Label htmlFor="name">Namn</Label>
        <Input id="name" name="name" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="parent_id">Förälder</Label>
        <select id="parent_id" name="parent_id" className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
          <option value="">Ingen (rotkategori)</option>
          {ordered.map((c) => (
            <option key={c.id} value={c.id}>
              {"  ".repeat(c.depth)}{c.depth > 0 ? "└ " : ""}{c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="image_url">Bild-URL (valfritt)</Label>
        <Input id="image_url" name="image_url" placeholder="https://…" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="sort_order">Sortering</Label>
        <Input id="sort_order" name="sort_order" type="number" defaultValue={0} />
      </div>
      {state?.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? <Loader2 className="animate-spin" /> : null}
        Skapa kategori
      </Button>
    </form>
  );
}
