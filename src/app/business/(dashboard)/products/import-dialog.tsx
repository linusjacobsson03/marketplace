"use client";

import { useRef, useState, useTransition } from "react";
import { FileSpreadsheet, Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { importProductsCsvAction, type ImportResult } from "./actions";

const TEMPLATE = `title,description,category,brand,price,size,color,color_hex,stock,sku
"White Linen Shirt","Relaxed shirt in 100% European linen","men-shirts","nord-atelier",899,S,White,#FFFFFF,5,WLS-S-WHT
"White Linen Shirt","","","","",M,White,#FFFFFF,8,WLS-M-WHT
"White Linen Shirt","","","","",L,White,#FFFFFF,6,WLS-L-WHT
"Classic Midi Dress","Romantic midi in viscose","women-dresses","bjork-bohem",1199,XS,Black,#000000,3,CMD-XS-BLK
"Classic Midi Dress","","","","",S,Black,#000000,5,CMD-S-BLK
"Classic Midi Dress","","","","",M,Black,#000000,4,CMD-M-BLK`;

function downloadTemplate() {
  const blob = new Blob([TEMPLATE], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "nordmark-product-template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function parsePreview(text: string): { headers: string[]; rows: string[][] } {
  const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter((l) => l.trim());
  if (lines.length < 2) return { headers: [], rows: [] };
  function split(line: string) {
    const f: string[] = [];
    let cur = "";
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; } else inQ = !inQ;
      } else if (ch === "," && !inQ) { f.push(cur.trim()); cur = ""; }
      else cur += ch;
    }
    f.push(cur.trim());
    return f;
  }
  return {
    headers: split(lines[0]).map((h) => h.replace(/"/g, "")),
    rows: lines.slice(1, 6).map(split),
  };
}

const COLUMNS = [
  { key: "title", label: "Produktnamn", required: true, example: "White Linen Shirt", note: "Samma titel på alla varianter av samma produkt" },
  { key: "description", label: "Beskrivning", required: false, example: "100% linen, relaxed fit", note: "Räcker att fylla i på första raden per produkt" },
  { key: "category", label: "Kategori", required: false, example: "men-shirts", note: "Kategori-slug (t.ex. women-dresses, men-trousers)" },
  { key: "brand", label: "Märke", required: false, example: "nord-atelier", note: "Varumärkets slug" },
  { key: "price", label: "Pris (kr)", required: true, example: "899", note: "Heltal i SEK" },
  { key: "size", label: "Storlek", required: false, example: "M", note: "XS / S / M / L / XL / 38 / One size…" },
  { key: "color", label: "Färg", required: false, example: "White", note: "Fritext färgnamn" },
  { key: "color_hex", label: "Färgkod", required: false, example: "#FFFFFF", note: "Hex-kod för färgpricken" },
  { key: "stock", label: "Lager", required: false, example: "10", note: "Antal i lager för varianten" },
  { key: "sku", label: "SKU", required: false, example: "WLS-M-WHT", note: "Lämna tomt för autogenerering" },
];

export function ImportDialog() {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<{ headers: string[]; rows: string[][] } | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, start] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  function reset() {
    setFile(null);
    setPreview(null);
    setResult(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  function handleClose() {
    setOpen(false);
    reset();
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
    setResult(null);
    if (!f) { setPreview(null); return; }
    const text = await f.text();
    setPreview(parsePreview(text));
  }

  function handleImport() {
    if (!file) return;
    start(async () => {
      try {
        const fd = new FormData();
        fd.append("file", file);
        const res = await importProductsCsvAction(fd);
        setResult(res);
      } catch (err) {
        setResult({ created: 0, skipped: 0, errors: [err instanceof Error ? err.message : "Något gick fel"] });
      }
    });
  }

  if (!open) {
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        <FileSpreadsheet className="h-4 w-4" />
        Importera CSV
      </Button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-background shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold">Importera produkter via CSV</h2>
            <p className="text-sm text-muted-foreground">Lägg till flera produkter på en gång</p>
          </div>
          <button onClick={handleClose} className="rounded-md p-1 hover:bg-secondary">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Result banner */}
          {result && (
            <div className={`rounded-lg border px-4 py-3 text-sm ${result.created > 0 ? "border-green-200 bg-green-50 text-green-900" : "border-destructive/30 bg-destructive/10 text-destructive"}`}>
              {result.created > 0 && (
                <p className="font-semibold">✓ {result.created} produkt{result.created !== 1 ? "er" : ""} skapade som utkast.</p>
              )}
              {result.skipped > 0 && <p>{result.skipped} rad{result.skipped !== 1 ? "er" : ""} hoppades över.</p>}
              {result.errors.length > 0 && (
                <ul className="mt-1 list-disc pl-4">
                  {result.errors.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              )}
            </div>
          )}

          {/* Template download */}
          <div className="rounded-xl border bg-muted/30 p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-medium">1. Ladda ner mall</p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Fyll i Excel eller Google Sheets och spara som CSV (UTF-8).
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={downloadTemplate} className="shrink-0">
                Ladda ner mall
              </Button>
            </div>
          </div>

          {/* Column reference */}
          <div>
            <p className="mb-2 font-medium">Kolumner</p>
            <div className="overflow-x-auto rounded-lg border text-sm">
              <table className="w-full">
                <thead className="bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Kolumn</th>
                    <th className="px-3 py-2">Rubrik</th>
                    <th className="px-3 py-2">Krav</th>
                    <th className="px-3 py-2">Exempel</th>
                    <th className="px-3 py-2">Tips</th>
                  </tr>
                </thead>
                <tbody>
                  {COLUMNS.map((col) => (
                    <tr key={col.key} className="border-t">
                      <td className="px-3 py-2 font-mono text-xs">{col.key}</td>
                      <td className="px-3 py-2 font-medium">{col.label}</td>
                      <td className="px-3 py-2">
                        {col.required
                          ? <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-xs text-destructive">Obligatorisk</span>
                          : <span className="text-muted-foreground text-xs">Valfri</span>}
                      </td>
                      <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{col.example}</td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">{col.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              <strong>Flera varianter:</strong> Använd samma <code className="bg-muted px-1 rounded">title</code> på flera rader — de groupas till en produkt med flera varianter.
              Alla produkter skapas som <strong>Utkast</strong> och kan skickas in för granskning efteråt.
            </p>
          </div>

          {/* File upload */}
          <div>
            <p className="mb-2 font-medium">2. Ladda upp CSV-fil</p>
            <label className="flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed px-6 py-8 text-sm text-muted-foreground transition-colors hover:border-foreground hover:text-foreground">
              <Upload className="h-6 w-6" />
              {file ? (
                <span className="font-medium text-foreground">{file.name} ({(file.size / 1024).toFixed(0)} KB)</span>
              ) : (
                <span>Klicka för att välja fil eller dra hit</span>
              )}
              <input ref={inputRef} type="file" accept=".csv,text/csv" hidden onChange={handleFileChange} />
            </label>
          </div>

          {/* Preview */}
          {preview && preview.headers.length > 0 && (
            <div>
              <p className="mb-2 font-medium text-sm">Förhandsvisning (första 5 rader)</p>
              <div className="overflow-x-auto rounded-lg border text-xs">
                <table className="w-full">
                  <thead className="bg-muted/40 text-left text-muted-foreground uppercase">
                    <tr>
                      {preview.headers.map((h) => <th key={h} className="px-2 py-2">{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.map((row, i) => (
                      <tr key={i} className="border-t">
                        {row.map((cell, j) => <td key={j} className="px-2 py-1.5 max-w-[140px] truncate">{cell}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t px-6 py-4">
          <Button variant="ghost" onClick={handleClose} disabled={pending}>Avbryt</Button>
          <Button onClick={handleImport} disabled={!file || pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {pending ? "Importerar…" : "Importera produkter"}
          </Button>
        </div>
      </div>
    </div>
  );
}
