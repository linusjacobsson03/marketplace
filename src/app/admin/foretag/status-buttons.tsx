"use client";

import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setWholesaleStatus } from "./actions";

export function StatusButtons({
  profileId,
  current,
}: {
  profileId: string;
  current: "none" | "pending" | "approved" | "rejected";
}) {
  const [pending, start] = useTransition();

  function run(status: "approved" | "rejected" | "pending") {
    start(async () => {
      const res = await setWholesaleStatus(profileId, status);
      if (res?.error) toast.error(res.error);
      else toast.success("Status uppdaterad");
    });
  }

  return (
    <div className="flex gap-2">
      {current !== "approved" ? (
        <Button size="sm" disabled={pending} onClick={() => run("approved")}>
          {pending ? <Loader2 className="animate-spin" /> : null}
          Godkänn
        </Button>
      ) : null}
      {current !== "rejected" ? (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => run("rejected")}>
          Avslå
        </Button>
      ) : null}
      {current !== "pending" ? (
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => run("pending")}>
          Sätt som granskning
        </Button>
      ) : null}
    </div>
  );
}
