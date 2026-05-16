import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/supabase/types";

export async function getRootCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("*")
    .is("parent_id", null)
    .order("sort_order", { ascending: true });
  return (data as Category[] | null) ?? [];
}

export type CategoryTree = {
  all: Category[];
  roots: Category[];
  byParent: Map<string | null, Category[]>;
  byId: Map<string, Category>;
  bySlug: Map<string, Category>;
  crossLinks: Map<string, Category[]>;
};

export async function getCategoryTree(): Promise<CategoryTree> {
  const supabase = await createClient();
  const [{ data }, crossLinksResult] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order", { ascending: true }),
    supabase.from("category_cross_links").select("source_id, target_id"),
  ]);
  const linkRows = crossLinksResult.error ? [] : crossLinksResult.data;
  const all = (data as Category[] | null) ?? [];
  const byParent = new Map<string | null, Category[]>();
  const byId = new Map<string, Category>();
  const bySlug = new Map<string, Category>();
  for (const c of all) {
    const arr = byParent.get(c.parent_id) ?? [];
    arr.push(c);
    byParent.set(c.parent_id, arr);
    byId.set(c.id, c);
    bySlug.set(c.slug, c);
  }
  // Build bidirectional cross-links map: one stored row surfaces on both ends
  const crossLinks = new Map<string, Category[]>();
  for (const { source_id, target_id } of (linkRows ?? []) as { source_id: string; target_id: string }[]) {
    const tgt = byId.get(target_id);
    if (tgt) { const arr = crossLinks.get(source_id) ?? []; arr.push(tgt); crossLinks.set(source_id, arr); }
    const src = byId.get(source_id);
    if (src) { const arr = crossLinks.get(target_id) ?? []; arr.push(src); crossLinks.set(target_id, arr); }
  }
  return { all, roots: byParent.get(null) ?? [], byParent, byId, bySlug, crossLinks };
}

export async function getCategoryBySlug(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("*").eq("slug", slug).maybeSingle();
  return data as Category | null;
}

/** Returns rootId + all descendant ids (BFS). Use to filter products by a category and everything below it. */
export function collectDescendantIds(tree: CategoryTree, rootId: string): string[] {
  const out: string[] = [rootId];
  const queue: string[] = [rootId];
  while (queue.length) {
    const id = queue.shift()!;
    const children = tree.byParent.get(id) ?? [];
    for (const c of children) {
      out.push(c.id);
      queue.push(c.id);
    }
  }
  return out;
}

/** Walk parent chain from a leaf up to the root. Returns array root..leaf (inclusive). */
export function getAncestry(tree: CategoryTree, leafId: string): Category[] {
  const chain: Category[] = [];
  let current: Category | undefined = tree.byId.get(leafId);
  while (current) {
    chain.unshift(current);
    current = current.parent_id ? tree.byId.get(current.parent_id) : undefined;
  }
  return chain;
}

export async function getBrands() {
  const supabase = await createClient();
  const { data } = await supabase.from("brands").select("*").order("name", { ascending: true });
  return data ?? [];
}

export async function getBrandBySlug(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("brands").select("*").eq("slug", slug).maybeSingle();
  return data;
}
