import { createClient } from "@/lib/supabase/server";

const MS_DAY = 86400000;

export type MerchantAnalyticsOpts = {
  /** ISO date string (inclusive start of day UTC-ish via slice) */
  from?: string;
  /** ISO date string (inclusive) */
  to?: string;
};

export type MerchantAnalytics = {
  revenueWindow: number;
  ordersWindow: number;
  aovWindow: number;
  returningPct: number;
  daily: { day: string; revenue: number }[];
  topProducts: { title: string; slug: string; revenue: number; units: number }[];
  topCategories: { name: string; revenue: number }[];
  fromDay: string;
  toDay: string;
};

function dayKeysBetween(fromDay: string, toDay: string): string[] {
  const keys: string[] = [];
  const a = new Date(fromDay + "T12:00:00.000Z");
  const b = new Date(toDay + "T12:00:00.000Z");
  for (let t = a.getTime(); t <= b.getTime(); t += MS_DAY) {
    keys.push(new Date(t).toISOString().slice(0, 10));
  }
  return keys;
}

export async function getMerchantAnalytics(merchantId: string, opts?: MerchantAnalyticsOpts): Promise<MerchantAnalytics> {
  const supabase = await createClient();
  const toDate = opts?.to ? new Date(opts.to) : new Date();
  const fromDate = opts?.from ? new Date(opts.from) : new Date(toDate.getTime() - 29 * MS_DAY);
  const since = fromDate.toISOString();
  const until = toDate.toISOString();
  const fromDay = since.slice(0, 10);
  const toDay = until.slice(0, 10);

  const { data: ordersWin } = await supabase
    .from("orders")
    .select("id, total, user_id, customer_email, created_at")
    .eq("merchant_id", merchantId)
    .in("status", ["paid", "fulfilled"])
    .gte("created_at", since)
    .lte("created_at", until);

  const listWin = ordersWin ?? [];
  const revenueWindow = listWin.reduce((s, o) => s + (o.total ?? 0), 0);
  const ordersWindow = listWin.length;
  const aovWindow = ordersWindow > 0 ? Math.round(revenueWindow / ordersWindow) : 0;

  const byCustomer = new Map<string, number>();
  for (const o of listWin) {
    const key = o.user_id ?? `email:${(o.customer_email ?? "").toLowerCase()}`;
    byCustomer.set(key, (byCustomer.get(key) ?? 0) + 1);
  }
  const withMultiple = [...byCustomer.values()].filter((c) => c > 1).length;
  const unique = byCustomer.size;
  const returningPct = unique > 0 ? Math.round((withMultiple / unique) * 100) : 0;

  const dayKeys = dayKeysBetween(fromDay, toDay);
  const dayMap = new Map<string, number>();
  for (const d of dayKeys) dayMap.set(d, 0);
  for (const o of listWin) {
    const key = (o.created_at as string).slice(0, 10);
    if (dayMap.has(key)) dayMap.set(key, (dayMap.get(key) ?? 0) + (o.total ?? 0));
  }
  const daily = [...dayMap.entries()].map(([day, revenue]) => ({ day, revenue }));

  const orderIds = listWin.map((o) => o.id);
  let topProducts: MerchantAnalytics["topProducts"] = [];
  let topCategories: MerchantAnalytics["topCategories"] = [];

  if (orderIds.length > 0) {
    const { data: items } = await supabase
      .from("order_items")
      .select(
        `qty, unit_price,
         variant:product_variants!inner(
           product_id,
           product:products!inner(id, title, slug, merchant_id, category:categories(name))
         )`,
      )
      .in("order_id", orderIds);

    type Row = {
      qty: number;
      unit_price: number;
      variant: {
        product: {
          id: string;
          title: string;
          slug: string;
          merchant_id: string;
          category: { name: string } | null;
        };
      };
    };

    const productAgg = new Map<string, { title: string; slug: string; revenue: number; units: number }>();
    const catAgg = new Map<string, number>();

    for (const row of (items ?? []) as unknown as Row[]) {
      const p = row.variant?.product;
      if (!p || p.merchant_id !== merchantId) continue;
      const line = (row.qty ?? 0) * (row.unit_price ?? 0);
      const cur = productAgg.get(p.id) ?? { title: p.title, slug: p.slug, revenue: 0, units: 0 };
      cur.revenue += line;
      cur.units += row.qty ?? 0;
      productAgg.set(p.id, cur);
      const catName = p.category?.name ?? "Övrigt";
      catAgg.set(catName, (catAgg.get(catName) ?? 0) + line);
    }

    topProducts = [...productAgg.values()]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
    topCategories = [...catAgg.entries()]
      .map(([name, revenue]) => ({ name, revenue }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }

  return {
    revenueWindow,
    ordersWindow,
    aovWindow,
    returningPct,
    daily,
    topProducts,
    topCategories,
    fromDay,
    toDay,
  };
}

export async function getMerchantOrdersCsvRows(
  merchantId: string,
  since: string,
  until: string,
): Promise<{ id: string; created_at: string; status: string; total: number; currency: string; customer_email: string | null }[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("id, created_at, status, total, currency, customer_email")
    .eq("merchant_id", merchantId)
    .gte("created_at", since)
    .lte("created_at", until)
    .order("created_at", { ascending: false });
  return (data ?? []) as {
    id: string;
    created_at: string;
    status: string;
    total: number;
    currency: string;
    customer_email: string | null;
  }[];
}
