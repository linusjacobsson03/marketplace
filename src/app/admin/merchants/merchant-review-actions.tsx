"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { approveMerchant, rejectMerchantApplication, unpublishMerchant } from "./actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  merchantId: string;
  approved: boolean;
  everApproved: boolean;
  rejectedAt: string | null;
};

export function MerchantReviewActions({ merchantId, approved, everApproved, rejectedAt }: Props) {
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [rejectNote, setRejectNote] = useState("");

  const isRejected = !!rejectedAt;
  const pendingFirstReview = !approved && !isRejected && !everApproved;
  const suspended = !approved && !isRejected && everApproved;

  if (approved) {
    return (
      <Button
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() => start(() => unpublishMerchant(merchantId))}
      >
        {pending ? <Loader2 className="animate-spin" /> : null}
        Avpublicera
      </Button>
    );
  }

  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button size="sm" disabled={pending} onClick={() => start(() => approveMerchant(merchantId))}>
        {pending ? <Loader2 className="animate-spin" /> : null}
        Godkänn
      </Button>

      {pendingFirstReview ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="destructive" type="button">
              Avslå
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Avslå ansökan</DialogTitle>
              <DialogDescription>
                Säljaren kan inte publicera produkter på marknadsplatsen. Hen kan fortfarande använda panelen och skicka
                in en reviderad ansökan.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 py-2">
              <Label htmlFor="reject-note">Meddelande till säljaren (valfritt)</Label>
              <Textarea
                id="reject-note"
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                rows={4}
                placeholder="T.ex. vad som saknas eller behöver förtydligas."
                maxLength={1000}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" type="button" onClick={() => setOpen(false)}>
                Avbryt
              </Button>
              <Button
                variant="destructive"
                disabled={pending}
                type="button"
                onClick={() =>
                  start(async () => {
                    await rejectMerchantApplication(merchantId, rejectNote);
                    setOpen(false);
                    setRejectNote("");
                  })
                }
              >
                {pending ? <Loader2 className="animate-spin" /> : null}
                Bekräfta avslag
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}

      {isRejected ? (
        <span className="self-center text-xs text-muted-foreground">Tidigare avslagen</span>
      ) : suspended ? (
        <span className="self-center text-xs text-muted-foreground">Avpublicerad</span>
      ) : null}
    </div>
  );
}
