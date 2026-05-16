const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function customerDetailPath(userId: string | null | undefined, email: string | null | undefined): string {
  if (userId && UUID_RE.test(userId)) return `/business/customers/${userId}`;
  const em = email?.trim().toLowerCase();
  if (!em) return "/business/customers";
  return `/business/customers/em-${Buffer.from(em, "utf8").toString("base64url")}`;
}

export function parseCustomerRouteParam(segment: string): { userId: string } | { email: string } | null {
  if (UUID_RE.test(segment)) return { userId: segment };
  if (segment.startsWith("em-")) {
    try {
      const email = Buffer.from(segment.slice(3), "base64url").toString("utf8").trim().toLowerCase();
      if (email.includes("@")) return { email };
    } catch {
      return null;
    }
  }
  return null;
}
