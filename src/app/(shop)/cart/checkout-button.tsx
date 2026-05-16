"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { startCheckoutAction } from "@/app/(shop)/actions/checkout";

export function CheckoutButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="xl"
      className="mt-5 w-full"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await startCheckoutAction();
          if (res.error) {
            toast.error(res.error);
            return;
          }
          if (res.url) {
            window.location.href = res.url;
          } else if (res.redirect) {
            router.push(res.redirect);
          }
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" /> : null}
      Gå till kassan
    </Button>
  );
}
