import { getCartItemCount } from "@/lib/cart";

export async function CartIndicator() {
  const count = await getCartItemCount();
  if (count <= 0) return null;
  return (
    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-semibold leading-none text-background">
      {count > 99 ? "99+" : count}
    </span>
  );
}
