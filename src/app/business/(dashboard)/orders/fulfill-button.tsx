"use client";

import { useTransition } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { markFulfilledAction } from "./actions";

export function FulfillButton({ orderId }: { orderId: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await markFulfilledAction(orderId);
          toast.success("Order markerad som skickad");
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
      Markera som skickad
    </Button>
  );
}
