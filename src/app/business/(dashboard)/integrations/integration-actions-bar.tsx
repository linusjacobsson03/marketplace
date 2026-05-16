"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw, Unplug } from "lucide-react";
import { syncNowAction, disconnectIntegrationAction } from "./actions";
import { useRouter } from "next/navigation";

export function IntegrationActionsBar({ integrationId }: { integrationId: string }) {
  const router = useRouter();
  const [syncPending, startSync] = useTransition();
  const [disconnectPending, startDisconnect] = useTransition();

  function handleSync() {
    startSync(async () => {
      await syncNowAction(integrationId);
      router.refresh();
    });
  }

  function handleDisconnect() {
    if (!confirm("Vill du koppla bort integrationen? Synkade produkter behålls som utkast.")) return;
    startDisconnect(async () => {
      await disconnectIntegrationAction(integrationId);
      router.refresh();
    });
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" variant="outline" onClick={handleSync} disabled={syncPending || disconnectPending}>
        <RefreshCw className="h-3.5 w-3.5" />
        {syncPending ? "Synkar..." : "Synka nu"}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={handleDisconnect}
        disabled={syncPending || disconnectPending}
      >
        <Unplug className="h-3.5 w-3.5" />
        Koppla bort
      </Button>
    </div>
  );
}
