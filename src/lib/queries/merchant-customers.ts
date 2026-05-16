import { createClient } from "@/lib/supabase/server";

export type MerchantCustomerRow = {
  userId: string | null;
  email: string | null;
  displayName: string | null;
  orderCount: number;
  totalSpend: number;
  firstAt: string;
  lastAt: string;
};

function pickName(addr: unknown): string | null {
  if (!addr || typeof addr !== "object") return null;
  const o = addr as Record<string, unknown>;
  const n = o.name ?? o.full_name ?? o.recipient;
  return typeof n === "string" && n.trim() ? n.trim() : null;
}

type Agg = {
  userId: string | null;
  email: string | null;
  names: Set<string>;
  orderCount: number;
  totalSpend: number;
  firstAt: string;
  lastAt: string;
};

export async function listMerchantCustomers(
  merchantId: string,
  opts: { q?: string; sort?: "spend" | "orders" | "recent" },
): Promise<MerchantCustomerRow[]> {
  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("orders")
    .select("id, total, user_id, customer_email, shipping_address, created_at")
    .eq("merchant_id", merchantId)
    .in("status", ["paid", "fulfilled"])
    .order("created_at", { ascending: true });

  const map = new Map<string, Agg>();

  for (const o of orders ?? []) {
    const email = (o.customer_email ?? "").trim().toLowerCase() || null;
    if (!o.user_id && !email) continue;

    const key = o.user_id ? `u:${o.user_id}` : `e:${email}`;
    const created = o.created_at as string;
    const nm = pickName(o.shipping_address);

    const cur = map.get(key);
    if (!cur) {
      map.set(key, {
        userId: o.user_id ?? null,
        email: o.user_id ? email : email!,
        names: new Set(nm ? [nm] : []),
        orderCount: 1,
        totalSpend: o.total ?? 0,
        firstAt: created,
        lastAt: created,
      });
      continue;
    }

    cur.orderCount += 1;
    cur.totalSpend += o.total ?? 0;
    if (created < cur.firstAt) cur.firstAt = created;
    if (created > cur.lastAt) cur.lastAt = created;
    if (nm) cur.names.add(nm);
    if (email) cur.email = email;
  }

  let rows: MerchantCustomerRow[] = [...map.values()].map((v) => ({
    userId: v.userId,
    email: v.email,
    displayName: [...v.names][0] ?? null,
    orderCount: v.orderCount,
    totalSpend: v.totalSpend,
    firstAt: v.firstAt,
    lastAt: v.lastAt,
  }));

  const q = opts.q?.trim().toLowerCase();
  if (q) {
    rows = rows.filter((r) => {
      const hay = `${r.email ?? ""} ${r.displayName ?? ""} ${r.userId ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }

  const sort = opts.sort ?? "spend";
  rows.sort((a, b) => {
    if (sort === "orders") return b.orderCount - a.orderCount;
    if (sort === "recent") return b.lastAt.localeCompare(a.lastAt);
    return b.totalSpend - a.totalSpend;
  });

  return rows;
}
