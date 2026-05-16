import { headers } from "next/headers";

/**
 * Bas-URL för redirects (t.ex. Stripe Connect return_url).
 * Följer den aktuella begäran så att localhost / preview / tunnel matchar webbläsaren.
 */
export async function getSiteUrl(): Promise<string> {
  try {
    const h = await headers();
    const hostRaw = h.get("x-forwarded-host") ?? h.get("host");
    const host = hostRaw?.split(",")[0]?.trim();
    if (host) {
      const protoRaw = h.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
      const proto =
        protoRaw === "https" || protoRaw === "http"
          ? protoRaw
          : host.startsWith("localhost") || host.startsWith("127.")
            ? "http"
            : "https";
      return `${proto}://${host}`;
    }
  } catch {
    // t.ex. utanför en request
  }
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL.replace(/\/$/, "")}`;
  return "http://localhost:3000";
}
