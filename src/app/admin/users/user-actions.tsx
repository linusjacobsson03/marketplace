"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { blockUserAction, unblockUserAction } from "./actions";

export function BlockButton({ userId, blocked }: { userId: string; blocked: boolean }) {
  const [pending, start] = useTransition();
  const [showConfirm, setShowConfirm] = useState(false);
  const [reason, setReason] = useState("");

  if (blocked) {
    return (
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => start(async () => { await unblockUserAction(userId); })}
      >
        {pending ? "…" : "Häv blockering"}
      </Button>
    );
  }

  if (showConfirm) {
    return (
      <div className="flex flex-col gap-2">
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Anledning (valfritt)"
          className="h-8 rounded-md border border-input bg-background px-2 text-xs"
        />
        <div className="flex gap-2">
          <Button
            variant="destructive"
            size="sm"
            disabled={pending}
            onClick={() => start(async () => { await blockUserAction(userId, reason); setShowConfirm(false); })}
          >
            {pending ? "…" : "Bekräfta block"}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setShowConfirm(false)}>Avbryt</Button>
        </div>
      </div>
    );
  }

  return (
    <Button variant="destructive" size="sm" onClick={() => setShowConfirm(true)}>
      Blockera
    </Button>
  );
}
