import { cookies } from "next/headers";

const COOKIE = "nm_checkout_discount";

export type CheckoutDiscountCookie = {
  merchantId: string;
  discountCodeId: string;
  code: string;
  percentOff: number;
};

export async function getCheckoutDiscount(): Promise<CheckoutDiscountCookie | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CheckoutDiscountCookie;
  } catch {
    return null;
  }
}

export async function setCheckoutDiscount(data: CheckoutDiscountCookie) {
  (await cookies()).set(COOKIE, JSON.stringify(data), {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 3600,
    path: "/",
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearCheckoutDiscount() {
  (await cookies()).delete(COOKIE);
}
