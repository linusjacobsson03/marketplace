"use client";

import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Image from "next/image";
import {
  ImagePlus, Loader2, Plus, Search, Sparkles, Trash2, X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveProductAction, uploadProductImage, type SaveProductState } from "./actions";
import { aiGenerateProductInfoAction } from "./ai-actions";

type Cat = { id: string; name: string; slug: string; parent_id: string | null };
type Brand = { id: string; name: string; slug: string };

type Variant = {
  size: string;
  color: string;
  color_hex: string;
  price: number;
  stock_qty: number;
  sku: string;
  barcode: string;
};

type InitialProduct = {
  id: string;
  title: string;
  description: string | null;
  brand_id: string | null;
  category_id: string | null;
  category_ids?: string[];
  base_price: number;
  compare_at_price?: number | null;
  cost_per_item?: number | null;
  tags?: string[];
  product_type?: string | null;
  status: "draft" | "active" | "archived" | "pending_review";
  variants: Variant[];
  images: string[];
  seo_title?: string | null;
  seo_description?: string | null;
  og_image_url?: string | null;
  weight_grams?: number | null;
  country_of_origin?: string | null;
  requires_shipping?: boolean;
  hs_code?: string | null;
  package_length_cm?: number | null;
  package_width_cm?: number | null;
  package_height_cm?: number | null;
  tax_included?: boolean;
  tax_category?: string | null;
};

const initialState: SaveProductState = {};

function newVariant(idx: number): Variant {
  return { size: "", color: "", color_hex: "#000000", price: 0, stock_qty: 1, sku: `SKU-${Date.now()}-${idx}`, barcode: "" };
}

function buildCategoryOptions(cats: Cat[]): { id: string; label: string; depth: number; name: string }[] {
  const byParent = new Map<string | null, Cat[]>();
  for (const c of cats) {
    const arr = byParent.get(c.parent_id) ?? [];
    arr.push(c);
    byParent.set(c.parent_id, arr);
  }
  const result: { id: string; label: string; depth: number; name: string }[] = [];
  function walk(parentId: string | null, depth: number) {
    for (const c of byParent.get(parentId) ?? []) {
      result.push({ id: c.id, label: `${"  ".repeat(depth)}${depth > 0 ? "└ " : ""}${c.name}`, depth, name: c.name });
      walk(c.id, depth + 1);
    }
  }
  walk(null, 0);
  return result;
}

const COUNTRIES = [
  "SE","DK","NO","FI","DE","FR","IT","ES","PT","PL","NL","BE","AT","CH",
  "GB","US","CN","VN","BD","IN","TR","KR","JP","MA","ET","PK","ID","TH",
];
const COUNTRY_NAMES: Record<string, string> = {
  SE:"Sverige",DK:"Danmark",NO:"Norge",FI:"Finland",DE:"Tyskland",
  FR:"Frankrike",IT:"Italien",ES:"Spanien",PT:"Portugal",PL:"Polen",
  NL:"Nederländerna",BE:"Belgien",AT:"Österrike",CH:"Schweiz",
  GB:"Storbritannien",US:"USA",CN:"Kina",VN:"Vietnam",BD:"Bangladesh",
  IN:"Indien",TR:"Turkiet",KR:"Sydkorea",JP:"Japan",MA:"Marocko",
  ET:"Etiopien",PK:"Pakistan",ID:"Indonesien",TH:"Thailand",
};

function CategoryMultiSelect({
  options,
  selected,
  onChange,
}: {
  options: { id: string; label: string; depth: number; name: string }[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    if (!search.trim()) return options;
    const q = search.toLowerCase();
    return options.filter((o) => o.name.toLowerCase().includes(q));
  }, [options, search]);

  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);
  }

  return (
    <div className="rounded-md border border-input">
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Sök kategori…"
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        {search && <button type="button" onClick={() => setSearch("")}><X className="h-3 w-3 text-muted-foreground" /></button>}
      </div>
      <div className="max-h-56 overflow-y-auto py-1">
        {filtered.length === 0 && (
          <p className="px-3 py-2 text-xs text-muted-foreground">Inga träffar</p>
        )}
        {filtered.map((opt) => (
          <label
            key={opt.id}
            className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm hover:bg-secondary"
            style={{ paddingLeft: `${12 + opt.depth * 16}px` }}
          >
            <input
              type="checkbox"
              checked={selected.includes(opt.id)}
              onChange={() => toggle(opt.id)}
              className="h-4 w-4 rounded border-input"
            />
            <span className={opt.depth === 0 ? "font-semibold" : opt.depth === 1 ? "font-medium" : "text-muted-foreground"}>
              {opt.name}
            </span>
          </label>
        ))}
      </div>
      {selected.length > 0 && (
        <div className="border-t px-3 py-2 text-xs text-muted-foreground">
          {selected.length} kategori{selected.length !== 1 ? "er" : ""} vald{selected.length !== 1 ? "a" : ""}
          <button type="button" onClick={() => onChange([])} className="ml-2 text-destructive hover:underline">Rensa</button>
        </div>
      )}
    </div>
  );
}

const TAX_CATEGORIES = [
  { value: "standard-25", label: "Standard 25 % moms" },
  { value: "reduced-12", label: "Reducerad 12 % moms" },
  { value: "reduced-6",  label: "Reducerad 6 % moms" },
  { value: "zero-0",     label: "0 % moms" },
];

export function ProductForm({
  categories,
  brands,
  initial,
  merchantApproved = true,
}: {
  categories: Cat[];
  brands: Brand[];
  merchantApproved?: boolean;
  initial?: InitialProduct;
}) {
  const [state, formAction, pending] = useActionState(saveProductAction, initialState);

  const [images, setImages]             = useState<string[]>(initial?.images ?? []);
  const [variants, setVariants]         = useState<Variant[]>(initial?.variants?.length ? initial.variants : [newVariant(0)]);
  const [tags, setTags]                 = useState<string>((initial?.tags ?? []).join(", "));
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(() => {
    if (initial?.category_ids?.length) return initial.category_ids;
    if (initial?.category_id) return [initial.category_id];
    return [];
  });
  const [requiresShipping, setRequiresShipping] = useState(initial?.requires_shipping ?? true);
  const [taxIncluded, setTaxIncluded]   = useState(initial?.tax_included ?? false);

  // form title for AI context
  const titleRef = useRef<HTMLInputElement>(null);
  const descRef  = useRef<HTMLTextAreaElement>(null);
  const seoTitleRef = useRef<HTMLInputElement>(null);
  const seoDescRef  = useRef<HTMLTextAreaElement>(null);
  const productTypeRef = useRef<HTMLInputElement>(null);

  const [uploading, startUpload]   = useTransition();
  const [aiLoading, startAi]       = useTransition();

  const catOptions = buildCategoryOptions(categories);

  // Keep OG pick in sync with images
  const [ogPick, setOgPick] = useState<string>(() => {
    const og = initial?.og_image_url?.trim();
    if (!og) return "";
    if ((initial?.images ?? []).includes(og)) return og;
    return og ? "CUSTOM" : "";
  });
  const [ogCustom, setOgCustom] = useState(() => {
    const og = initial?.og_image_url?.trim();
    if (!og || (initial?.images ?? []).includes(og)) return "";
    return og;
  });
  useEffect(() => {
    if (ogPick && ogPick !== "CUSTOM" && !images.includes(ogPick)) setOgPick("");
  }, [images, ogPick]);

  function patchVariant(i: number, patch: Partial<Variant>) {
    setVariants((prev) => prev.map((v, idx) => (idx === i ? { ...v, ...patch } : v)));
  }

  async function handleUpload(files: FileList | null) {
    if (!files?.length) return;
    startUpload(async () => {
      const next = [...images];
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await uploadProductImage(fd);
        if (res.error) toast.error(res.error);
        else if (res.url) next.push(res.url);
      }
      setImages(next);
    });
  }

  function handleAiFill() {
    const url = images[0];
    if (!url) return;
    startAi(async () => {
      toast.loading("AI analyserar bilden…", { id: "ai-fill" });
      const res = await aiGenerateProductInfoAction(url);
      toast.dismiss("ai-fill");
      if (res.error) { toast.error(res.error); return; }
      const d = res.data!;
      if (titleRef.current && d.title)        titleRef.current.value = d.title;
      if (descRef.current && d.description)   descRef.current.value  = d.description;
      if (productTypeRef.current && d.product_type) productTypeRef.current.value = d.product_type;
      if (d.tags?.length)                     setTags(d.tags.join(", "));
      if (seoTitleRef.current && d.seo_title) seoTitleRef.current.value = d.seo_title;
      if (seoDescRef.current && d.seo_description) seoDescRef.current.value = d.seo_description;
      toast.success("Formuläret fyllt i med AI!");
    });
  }

  return (
    <form action={formAction}>
      {/* Hidden serialized state */}
      {initial?.id ? <input type="hidden" name="productId" value={initial.id} /> : null}
      <input type="hidden" name="variants"       value={JSON.stringify(variants)} />
      <input type="hidden" name="images"         value={JSON.stringify(images)} />
      <input type="hidden" name="og_image_pick"  value={ogPick} />
      <input type="hidden" name="og_image_custom" value={ogPick === "CUSTOM" ? ogCustom : ""} />
      <input type="hidden" name="requires_shipping" value={requiresShipping ? "true" : "false"} />
      <input type="hidden" name="tax_included"   value={taxIncluded ? "true" : "false"} />
      <input type="hidden" name="category_ids"   value={JSON.stringify(selectedCategoryIds)} />

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        {/* ── MAIN COLUMN ── */}
        <div className="space-y-5">

          {/* ── MEDIA ── */}
          <section className="rounded-xl border bg-card p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Media</h2>
            <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {images.map((url, idx) => (
                <div key={url} className="group relative aspect-[4/5] overflow-hidden rounded-lg border bg-secondary">
                  <Image src={url} alt="" fill sizes="20vw" className="object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages((p) => p.filter((_, i) => i !== idx))}
                    className="absolute right-1.5 top-1.5 hidden h-6 w-6 items-center justify-center rounded-full bg-background/90 shadow group-hover:flex"
                  >
                    <X className="h-3 w-3" />
                  </button>
                  {idx === 0 && <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 py-0.5 text-[10px] text-white">Huvudbild</span>}
                </div>
              ))}
              <label className="flex aspect-[4/5] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed text-xs text-muted-foreground transition-colors hover:border-foreground hover:text-foreground">
                {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
                <span className="text-center leading-tight">{uploading ? "Laddar…" : "Lägg till\nbilder"}</span>
                <input type="file" accept="image/*" multiple hidden onChange={(e) => handleUpload(e.target.files)} />
              </label>
            </div>
            {images.length > 0 && (
              <button
                type="button"
                onClick={handleAiFill}
                disabled={aiLoading}
                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-violet-200 bg-violet-50 px-4 py-2 text-sm font-medium text-violet-700 transition-colors hover:bg-violet-100 disabled:opacity-60 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300"
              >
                {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {aiLoading ? "Analyserar…" : "Hämta info med AI"}
              </button>
            )}
            <p className="mt-2 text-xs text-muted-foreground">Max 8 MB per bild. Du kan ladda upp flera på en gång.</p>
          </section>

          {/* ── TITEL & BESKRIVNING ── */}
          <section className="rounded-xl border bg-card p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Titel &amp; beskrivning</h2>
            <div className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="title">Produktnamn *</Label>
                <Input ref={titleRef} id="title" name="title" defaultValue={initial?.title} required placeholder="T.ex. Klassisk linneskjorta" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="description">Beskrivning</Label>
                <Textarea ref={descRef} id="description" name="description" rows={6} defaultValue={initial?.description ?? ""} placeholder="Material, passform, vårdråd, storlekar…" />
              </div>
            </div>
          </section>

          {/* ── PRISSÄTTNING ── */}
          <section className="rounded-xl border bg-card p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Prissättning</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="base_price">Pris (kr) *</Label>
                <Input id="base_price" name="base_price" type="number" min={0} defaultValue={initial?.base_price ?? ""} required placeholder="599" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="compare_at_price">Jämförpris (kr)</Label>
                <Input id="compare_at_price" name="compare_at_price" type="number" min={0} defaultValue={initial?.compare_at_price ?? ""} placeholder="799" />
                <p className="text-xs text-muted-foreground">Ursprungspris — visas genomstruket</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cost_per_item">Kostnad/artikel (kr)</Label>
                <Input id="cost_per_item" name="cost_per_item" type="number" min={0} defaultValue={initial?.cost_per_item ?? ""} placeholder="200" />
                <p className="text-xs text-muted-foreground">Visas ej för kunder</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-6">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={taxIncluded}
                  onChange={(e) => setTaxIncluded(e.target.checked)}
                  className="h-4 w-4 rounded border-input"
                />
                Priset inkluderar moms
              </label>
            </div>
            <div className="mt-4 space-y-1.5">
              <Label htmlFor="tax_category">Skattekategori</Label>
              <select
                id="tax_category"
                name="tax_category"
                defaultValue={initial?.tax_category ?? "standard-25"}
                className="flex h-10 w-full max-w-xs rounded-md border border-input bg-background px-3 text-sm"
              >
                {TAX_CATEGORIES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
          </section>

          {/* ── VARIANTER ── */}
          <section className="rounded-xl border bg-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Varianter</h2>
              <Button type="button" variant="outline" size="sm" onClick={() => setVariants((p) => [...p, newVariant(p.length)])}>
                <Plus className="h-3.5 w-3.5" /> Lägg till
              </Button>
            </div>
            <div className="mt-4 space-y-3">
              {variants.map((v, i) => (
                <div key={i} className="rounded-lg border p-3">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Storlek</Label>
                      <Input value={v.size} placeholder="M" onChange={(e) => patchVariant(i, { size: e.target.value })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Färg</Label>
                      <div className="flex gap-2">
                        <Input value={v.color} placeholder="Svart" className="flex-1" onChange={(e) => patchVariant(i, { color: e.target.value })} />
                        <input
                          type="color"
                          value={v.color_hex}
                          onChange={(e) => patchVariant(i, { color_hex: e.target.value })}
                          className="h-10 w-12 cursor-pointer rounded-md border border-input bg-background p-1"
                          title="Välj färgkod"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Pris (kr)</Label>
                      <Input type="number" min={0} value={v.price} onChange={(e) => patchVariant(i, { price: Number(e.target.value) })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Lager</Label>
                      <Input type="number" min={0} value={v.stock_qty} onChange={(e) => patchVariant(i, { stock_qty: Number(e.target.value) })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">SKU</Label>
                      <Input value={v.sku} onChange={(e) => patchVariant(i, { sku: e.target.value })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Streckkod (EAN / UPC)</Label>
                      <Input value={v.barcode} placeholder="4901234567890" onChange={(e) => patchVariant(i, { barcode: e.target.value })} />
                    </div>
                  </div>
                  {variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setVariants((p) => p.filter((_, idx) => idx !== i))}
                      className="mt-3 inline-flex items-center gap-1 text-xs text-destructive hover:underline"
                    >
                      <Trash2 className="h-3 w-3" /> Ta bort variant
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* ── FRAKT & LEVERANS ── */}
          <section className="rounded-xl border bg-card p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Frakt &amp; leverans</h2>
            <div className="mt-4 space-y-5">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={requiresShipping}
                  onChange={(e) => setRequiresShipping(e.target.checked)}
                  className="h-4 w-4 rounded border-input"
                />
                Fysisk produkt (kräver frakt)
              </label>

              {requiresShipping && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="weight_grams">Vikt (gram)</Label>
                      <Input id="weight_grams" name="weight_grams" type="number" min={0} defaultValue={initial?.weight_grams ?? ""} placeholder="350" />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="country_of_origin">Ursprungsland</Label>
                      <select
                        id="country_of_origin"
                        name="country_of_origin"
                        defaultValue={initial?.country_of_origin ?? ""}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      >
                        <option value="">Välj land…</option>
                        {COUNTRIES.map((cc) => (
                          <option key={cc} value={cc}>{COUNTRY_NAMES[cc] ?? cc}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Paketstorlek (cm) — L × B × H</Label>
                    <div className="flex items-center gap-2">
                      <Input name="package_length_cm" type="number" min={0} step="0.1" defaultValue={initial?.package_length_cm ?? ""} placeholder="30" className="w-24" />
                      <span className="text-muted-foreground">×</span>
                      <Input name="package_width_cm" type="number" min={0} step="0.1" defaultValue={initial?.package_width_cm ?? ""} placeholder="20" className="w-24" />
                      <span className="text-muted-foreground">×</span>
                      <Input name="package_height_cm" type="number" min={0} step="0.1" defaultValue={initial?.package_height_cm ?? ""} placeholder="5" className="w-24" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="hs_code">HS-kod (tulltaxekod)</Label>
                    <Input id="hs_code" name="hs_code" defaultValue={initial?.hs_code ?? ""} placeholder="6109.10" className="max-w-xs font-mono" />
                    <p className="text-xs text-muted-foreground">Harmoniserat system — krävs vid internationella leveranser.</p>
                  </div>
                </>
              )}
            </div>
          </section>
        </div>

        {/* ── SIDEBAR ── */}
        <div className="space-y-5">

          {/* ── STATUS ── */}
          <section className="rounded-xl border bg-card p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Status</h2>
            <div className="mt-3 space-y-2">
              {!merchantApproved && (
                <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  Butiken behöver godkännas av Nordmark innan du kan skicka in för granskning.
                </p>
              )}
              <select
                name="status"
                defaultValue={initial?.status ?? "draft"}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="draft">Utkast</option>
                {merchantApproved && <option value="pending_review">Skicka in för granskning</option>}
                {initial?.status === "active" && <option value="active">Aktiv (publicerad)</option>}
                <option value="archived">Arkiverad</option>
              </select>
              {merchantApproved && initial?.status !== "active" && (
                <p className="text-xs text-muted-foreground">Välj &quot;Skicka in för granskning&quot; för att publicera via Nordmark.</p>
              )}
            </div>
            {state?.error && (
              <p className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">{state.error}</p>
            )}
            <Button type="submit" className="mt-4 w-full" disabled={pending} size="lg">
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {pending ? "Sparar…" : initial?.id ? "Spara ändringar" : "Skapa produkt"}
            </Button>
          </section>

          {/* ── PRODUKTORGANISATION ── */}
          <section className="rounded-xl border bg-card p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Organisation</h2>
            <div className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="product_type">Produkttyp</Label>
                <Input ref={productTypeRef} id="product_type" name="product_type" defaultValue={initial?.product_type ?? ""} placeholder="T.ex. Skjorta, Klänning, Sneakers" />
              </div>
              <div className="space-y-1.5">
                <Label>Märke</Label>
                <select
                  name="brand_id"
                  defaultValue={initial?.brand_id ?? ""}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">Välj märke</option>
                  {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Kategori <span className="text-xs text-muted-foreground">(välj en eller flera)</span></Label>
                <CategoryMultiSelect
                  options={catOptions}
                  selected={selectedCategoryIds}
                  onChange={setSelectedCategoryIds}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tags">Taggar</Label>
                <Input
                  id="tags"
                  name="tags"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="linne, sommar, relaxed-fit"
                />
                <p className="text-xs text-muted-foreground">Kommaseparerade taggar</p>
              </div>
            </div>
          </section>

          {/* ── SEO ── */}
          <section className="rounded-xl border bg-card p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">SEO &amp; delning</h2>
            <div className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="seo_title">Sidrubrik (max 60 tecken)</Label>
                <Input ref={seoTitleRef} id="seo_title" name="seo_title" maxLength={60} defaultValue={initial?.seo_title ?? ""} placeholder="Visas i Google" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="seo_description">Metabeskrivning (max 160 tecken)</Label>
                <Textarea ref={seoDescRef} id="seo_description" name="seo_description" rows={3} maxLength={160} defaultValue={initial?.seo_description ?? ""} placeholder="Kort säljande mening…" />
              </div>
              <div className="space-y-1.5">
                <Label>OG-bild vid delning</Label>
                <select
                  value={ogPick === "" ? "__auto__" : ogPick}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === "__auto__") { setOgPick(""); setOgCustom(""); }
                    else if (v === "CUSTOM") setOgPick("CUSTOM");
                    else { setOgPick(v); setOgCustom(""); }
                  }}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="__auto__">Första produktbilden</option>
                  {images.map((url) => (
                    <option key={url} value={url}>{url.slice(-30)}</option>
                  ))}
                  <option value="CUSTOM">Annan URL…</option>
                </select>
                {ogPick === "CUSTOM" && (
                  <Input value={ogCustom} onChange={(e) => setOgCustom(e.target.value)} placeholder="https://…" className="font-mono text-xs" />
                )}
              </div>
            </div>
          </section>

        </div>
      </div>
    </form>
  );
}
