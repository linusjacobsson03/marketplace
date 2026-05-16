import { NextResponse } from "next/server";
import { getMerchantForUser } from "@/lib/auth";
import { getMerchantOrdersCsvRows } from "@/lib/queries/merchant-analytics";

export async function GET(req: Request) {
  const merchant = await getMerchantForUser();
  if (!merchant) return new NextResponse("Unauthorized", { status: 401 });

  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const toDate = to ? new Date(to) : new Date();
  const fromDate = from ? new Date(from) : new Date(toDate.getTime() - 29 * 86400000);
  const since = fromDate.toISOString();
  const until = toDate.toISOString();

  const rows = await getMerchantOrdersCsvRows(merchant.id, since, until);
  const header = ["order_id", "created_at", "status", "total_kr", "currency", "customer_email"];
  const lines = rows.map((r) =>
    [
      r.id,
      r.created_at,
      r.status,
      String(r.total),
      r.currency,
      (r.customer_email ?? "").replaceAll('"', '""'),
    ].join(","),
  );
  const csv = [header.join(","), ...lines].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ordrar-${since.slice(0, 10)}-${until.slice(0, 10)}.csv"`,
    },
  });
}
