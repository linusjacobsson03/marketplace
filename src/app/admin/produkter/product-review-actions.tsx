"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { approveProduct, rejectProduct } from "./actions";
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

export function ProductReviewActions({ productId }: { productId: string }) {
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [rejectNote, setRejectNote] = useState("");

  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button size="sm" disabled={pending} onClick={() => start(() => approveProduct(productId))}>
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
        Godkänn
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button size="sm" variant="destructive" type="button" disabled={pending}>
            Avslå
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Avslå produkt</DialogTitle>
            <DialogDescription>
              Produkten skickas tillbaka till handlarens utkast. Ange gärna vad som behöver åtgärdas.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="reject-note">Meddelande till handlaren (valfritt)</Label>
            <Textarea
              id="reject-note"
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              rows={4}
              placeholder="T.ex. saknade bilder, bristfällig beskrivning, fel kategori…"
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
                  await rejectProduct(productId, rejectNote);
                  setOpen(false);
                  setRejectNote("");
                })
              }
            >
              {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              Bekräfta avslag
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
