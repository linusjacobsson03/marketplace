"use client";

import { useTransition } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { startStripeConnect } from "./actions";

export function ConnectButton({ hasAccount }: { hasAccount: boolean }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="lg"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await startStripeConnect();
          if (res.error) {
            toast.error(res.error);
            return;
          }
          if (res.url) window.location.href = res.url;
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" /> : null}
      {hasAccount ? "Fortsätt med Stripe" : "Anslut Stripe"} <ArrowRight className="h-4 w-4" />
    </Button>
  );
}
