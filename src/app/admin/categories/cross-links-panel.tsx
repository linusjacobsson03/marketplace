"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addCrossLinkAction, removeCrossLinkAction } from "./actions";

type Cat = { id: string; name: string; parent_id: string | null; sort_order?: number };
type Link = { source_id: string; target_id: string };

function buildOrdered(cats: Cat[]): { id: string; name: string; depth: number }[] {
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

export function CrossLinksPanel({
  categories,
  links,
}: {
  categories: Cat[];
  links: Link[];
}) {
  const [pending, startTransition] = useTransition();
  const catById = new Map(categories.map((c) => [c.id, c]));
  const ordered = buildOrdered(categories);

  function handleAdd(formData: FormData) {
    const source = formData.get("source_id") as string;
    const target = formData.get("target_id") as string;
    startTransition(() => { addCrossLinkAction(source, target); });
  }

  return (
    <div className="space-y-4">
      {links.length > 0 ? (
        <div className="overflow-x-auto rounded-md border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-2">Kategori A</th>
                <th className="px-4 py-2">Kategori B</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {links.map(({ source_id, target_id }) => (
                <tr key={`${source_id}-${target_id}`} className="border-t">
                  <td className="px-4 py-2">{catById.get(source_id)?.name ?? source_id}</td>
                  <td className="px-4 py-2">{catById.get(target_id)?.name ?? target_id}</td>
                  <td className="px-4 py-2 text-right">
                    <button
                      disabled={pending}
                      onClick={() => startTransition(() => removeCrossLinkAction(source_id, target_id))}
                      className="inline-flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:text-destructive disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Inga cross-links ännu.</p>
      )}

      <form action={handleAdd} className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Kategori A</label>
          <select name="source_id" required className="flex h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
            <option value="">Välj…</option>
            {ordered.map((c) => (
              <option key={c.id} value={c.id}>
                {"  ".repeat(c.depth)}{c.depth > 0 ? "└ " : ""}{c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1 space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Kategori B</label>
          <select name="target_id" required className="flex h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
            <option value="">Välj…</option>
            {ordered.map((c) => (
              <option key={c.id} value={c.id}>
                {"  ".repeat(c.depth)}{c.depth > 0 ? "└ " : ""}{c.name}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" disabled={pending} className="shrink-0">
          Lägg till
        </Button>
      </form>
    </div>
  );
}
