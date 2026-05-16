import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  console.warn("STRIPE_SECRET_KEY saknas — Stripe-funktioner kommer inte fungera.");
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "sk_test_placeholder", {
  apiVersion: "2025-02-24.acacia",
  appInfo: { name: "Nordmark Marketplace", version: "0.1.0" },
});

export const PLATFORM_FEE_PERCENT = Number(process.env.PLATFORM_FEE_PERCENT ?? "8");

export function calculatePlatformFee(amount: number) {
  return Math.round((amount * PLATFORM_FEE_PERCENT) / 100);
}
