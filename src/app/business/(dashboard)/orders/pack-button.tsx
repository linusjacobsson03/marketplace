"use client";

import { useTransition } from "react";
import { Loader2, Package } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { markPackedAction } from "./actions";

export function PackButton({ orderId }: { orderId: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await markPackedAction(orderId);
          toast.success("Order markerad som packad");
        })
      }
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Package className="h-4 w-4" />}
      Markera packad
    </Button>
  );
}
