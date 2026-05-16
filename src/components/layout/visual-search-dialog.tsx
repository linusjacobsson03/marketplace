"use client";

import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { Camera, Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { visualSearchAction, type VisualSearchProduct } from "@/app/(shop)/actions/visual-search";
import { formatPrice } from "@/lib/utils";

export function VisualSearchButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Sök med bild"
        className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
      >
        <Camera className="h-4 w-4" />
      </button>
      <VisualSearchDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

function VisualSearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<VisualSearchProduct[] | null>(null);
  const [pending, start] = useTransition();

  function handleFile(f: File) {
    setError(null);
    setResults(null);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f?.type.startsWith("image/")) handleFile(f);
  }

  function reset() {
    setPreview(null);
    setFile(null);
    setError(null);
    setResults(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  function handleSearch() {
    if (!file) return;
    start(async () => {
      const fd = new FormData();
      fd.append("image", file);
      const result = await visualSearchAction(fd);
      if ("error" in result) {
        setError(result.error);
      } else {
        setResults(result.products);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="max-w-2xl">
        <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
          <Camera className="h-5 w-5" />
          Sök med bild
        </DialogTitle>

        <div className="space-y-4">
          {/* Upload area or preview */}
          {!preview ? (
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              className="flex flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed border-input bg-secondary/30 px-6 py-10 text-center transition-colors hover:border-foreground/40"
            >
              <Upload className="h-9 w-9 text-muted-foreground" />
              <div>
                <p className="font-medium">Dra och släpp en bild här</p>
                <p className="mt-0.5 text-sm text-muted-foreground">eller välj från din enhet</p>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                  <Upload className="mr-1.5 h-4 w-4" />
                  Välj bild
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (fileRef.current) {
                      fileRef.current.setAttribute("capture", "environment");
                      fileRef.current.click();
                    }
                  }}
                >
                  <Camera className="mr-1.5 h-4 w-4" />
                  Ta foto
                </Button>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
              />
            </div>
          ) : (
            <div className="flex gap-4">
              {/* Uploaded image preview */}
              <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-lg border bg-secondary/20">
                <Image src={preview} alt="Uppladdad bild" fill className="object-cover" />
                <button
                  type="button"
                  onClick={reset}
                  className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-background/80 shadow"
                  aria-label="Ta bort"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>

              <div className="flex flex-1 flex-col justify-between">
                {!results && !pending && (
                  <p className="text-sm text-muted-foreground">Klicka nedan för att hitta visuellt liknande produkter.</p>
                )}
                {pending && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyserar bilden…
                  </div>
                )}
                {error && (
                  <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {error}
                  </p>
                )}
                {!results && (
                  <Button onClick={handleSearch} disabled={pending} className="self-start">
                    {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    {pending ? "Söker…" : "Hitta liknande"}
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Results grid */}
          {results && results.length > 0 && (
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {results.length} liknande produkter
              </p>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {results.slice(0, 12).map((p) => (
                  <Link
                    key={p.id}
                    href={`/p/${p.slug}`}
                    onClick={() => onOpenChange(false)}
                    className="group rounded-lg border bg-card overflow-hidden transition-shadow hover:shadow-md"
                  >
                    <div className="relative aspect-square bg-secondary/20">
                      {p.image_url ? (
                        <Image
                          src={p.image_url}
                          alt={p.title}
                          fill
                          className="object-cover transition-transform group-hover:scale-105"
                          sizes="150px"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground text-xs">
                          Ingen bild
                        </div>
                      )}
                    </div>
                    <div className="p-2">
                      <p className="truncate text-xs font-medium">{p.title}</p>
                      <p className="text-xs text-muted-foreground">{formatPrice(p.base_price, p.currency)}</p>
                    </div>
                  </Link>
                ))}
              </div>
              {results.length > 12 && (
                <p className="mt-2 text-center text-xs text-muted-foreground">
                  Visar 12 av {results.length} resultat
                </p>
              )}
            </div>
          )}
        </div>

        <p className="text-center text-xs text-muted-foreground">
          AI matchar bildens utseende mot produkter i sortimentet.
        </p>
      </DialogContent>
    </Dialog>
  );
}
