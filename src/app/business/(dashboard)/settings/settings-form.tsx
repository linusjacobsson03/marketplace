"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import Image from "next/image";
import { ChevronDown, ImagePlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { uploadProductImage } from "@/app/business/(dashboard)/products/actions";
import { updateMerchantSettings, type SettingsState } from "./actions";
import type { Merchant } from "@/lib/supabase/types";

const initialState: SettingsState = {};

export function SettingsForm({ merchant }: { merchant: Merchant }) {
  const [state, formAction, pending] = useActionState(updateMerchantSettings, initialState);
  const [logo, setLogo] = useState(merchant.logo_url ?? "");
  const [banner, setBanner] = useState(merchant.banner_url ?? "");
  const [ogImage, setOgImage] = useState(merchant.og_image_url ?? "");
  const [uploading, startUpload] = useTransition();

  useEffect(() => {
    if (state.ok) toast.success("Inställningar sparade");
  }, [state]);

  function upload(slot: "logo" | "banner" | "og", file?: File | null) {
    if (!file) return;
    startUpload(async () => {
      const fd = new FormData();
      fd.append("file", file);
      const res = await uploadProductImage(fd);
      if (res.error) toast.error(res.error);
      else if (res.url) {
        if (slot === "logo") setLogo(res.url);
        else if (slot === "banner") setBanner(res.url);
        else setOgImage(res.url);
      }
    });
  }

  const accent = merchant.accent_color ?? "#0F172A";

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="logo_url" value={logo} />
      <input type="hidden" name="banner_url" value={banner} />
      <input type="hidden" name="og_image_url" value={ogImage} />

      <div className="space-y-2">
        <Label>URL-slug</Label>
        <Input value={merchant.slug} readOnly disabled />
        <p className="text-xs text-muted-foreground">Slug kan inte ändras efter att butiken skapats.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="store_name">Butikens namn</Label>
        <Input id="store_name" name="store_name" defaultValue={merchant.store_name} required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Kort beskrivning (kortrad under namn)</Label>
        <Textarea id="description" name="description" defaultValue={merchant.description ?? ""} rows={5} required />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ImageSlot label="Logo" url={logo} onUpload={(f) => upload("logo", f)} aspect="aspect-square" uploading={uploading} />
        <ImageSlot label="Banner" url={banner} onUpload={(f) => upload("banner", f)} aspect="aspect-[3/1]" uploading={uploading} />
      </div>

      <details className="group rounded-xl border bg-card open:shadow-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-semibold">
          Butikens startsida (hero)
          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-4 border-t px-5 py-4">
          <div className="space-y-2">
            <Label htmlFor="hero_title">Hero-rubrik</Label>
            <Input id="hero_title" name="hero_title" defaultValue={merchant.hero_title ?? ""} placeholder="T.ex. Vårkollektion 2026" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="hero_subtitle">Hero-underrad</Label>
            <Input
              id="hero_subtitle"
              name="hero_subtitle"
              defaultValue={merchant.hero_subtitle ?? ""}
              placeholder="Kort säljande mening ovanpå bannern"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="about">Om oss (längre text)</Label>
            <Textarea id="about" name="about" rows={8} defaultValue={merchant.about ?? ""} placeholder="Berätta om butiken, material, värderingar…" />
          </div>
        </div>
      </details>

      <details className="group rounded-xl border bg-card open:shadow-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-semibold">
          Kontakt
          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="grid gap-4 border-t px-5 py-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="contact_email">Kontakt-e-post</Label>
            <Input id="contact_email" name="contact_email" type="email" defaultValue={merchant.contact_email ?? ""} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="contact_phone">Telefon</Label>
            <Input id="contact_phone" name="contact_phone" defaultValue={merchant.contact_phone ?? ""} />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="contact_address">Adress</Label>
            <Textarea id="contact_address" name="contact_address" rows={2} defaultValue={merchant.contact_address ?? ""} />
          </div>
        </div>
      </details>

      <details className="group rounded-xl border bg-card open:shadow-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-semibold">
          Avsändaradress (frakt)
          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-3 border-t px-5 py-4">
          <p className="text-xs text-muted-foreground">
            Används som avsändaradress på fraktsedlar. Krävs för att skapa fraktsedlar via systemet.
          </p>
          <div className="space-y-2">
            <Label htmlFor="sender_name">Företag / avsändarnamn</Label>
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            <Input id="sender_name" name="sender_name" defaultValue={(merchant as any).sender_name ?? ""} placeholder="Butik AB" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sender_street">Gatuadress</Label>
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            <Input id="sender_street" name="sender_street" defaultValue={(merchant as any).sender_street ?? ""} placeholder="Storgatan 1" />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="sender_postal_code">Postnummer</Label>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              <Input id="sender_postal_code" name="sender_postal_code" defaultValue={(merchant as any).sender_postal_code ?? ""} placeholder="123 45" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sender_city">Stad</Label>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              <Input id="sender_city" name="sender_city" defaultValue={(merchant as any).sender_city ?? ""} placeholder="Stockholm" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="sender_country">Land</Label>
            <select
              id="sender_country"
              name="sender_country"
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              defaultValue={(merchant as any).sender_country ?? "SE"}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
            >
              <option value="SE">Sverige</option>
              <option value="NO">Norge</option>
              <option value="DK">Danmark</option>
              <option value="FI">Finland</option>
            </select>
          </div>
        </div>
      </details>

      <details className="group rounded-xl border bg-card open:shadow-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-semibold">
          Sociala kanaler
          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="grid gap-4 border-t px-5 py-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="social_instagram">Instagram</Label>
            <Input id="social_instagram" name="social_instagram" defaultValue={merchant.social_instagram ?? ""} placeholder="URL eller @namn" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="social_facebook">Facebook</Label>
            <Input id="social_facebook" name="social_facebook" defaultValue={merchant.social_facebook ?? ""} placeholder="URL" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="social_tiktok">TikTok</Label>
            <Input id="social_tiktok" name="social_tiktok" defaultValue={merchant.social_tiktok ?? ""} placeholder="URL eller @namn" />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="social_website">Webbplats</Label>
            <Input id="social_website" name="social_website" defaultValue={merchant.social_website ?? ""} placeholder="https://…" />
          </div>
        </div>
      </details>

      <details className="group rounded-xl border bg-card open:shadow-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-semibold">
          Tema
          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t px-5 py-4">
          <div className="space-y-2">
            <Label htmlFor="accent_color">Accentfärg (knappar &amp; highlights på butikssidan)</Label>
            <div className="flex items-center gap-3">
              <Input id="accent_color" name="accent_color" type="color" defaultValue={accent} className="h-12 w-20 cursor-pointer" />
              <span className="text-sm text-muted-foreground">{accent}</span>
            </div>
          </div>
        </div>
      </details>

      <details className="group rounded-xl border bg-card open:shadow-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-semibold">
          SEO &amp; delning (butik)
          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-4 border-t px-5 py-4">
          <div className="space-y-2">
            <Label htmlFor="seo_title">Meta-titel</Label>
            <Input id="seo_title" name="seo_title" maxLength={70} defaultValue={merchant.seo_title ?? ""} placeholder={merchant.store_name} />
            <p className="text-xs text-muted-foreground">Max 70 tecken. Lämna tom för att använda butiksnamn.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="seo_description">Meta-beskrivning</Label>
            <Textarea
              id="seo_description"
              name="seo_description"
              maxLength={320}
              rows={3}
              defaultValue={merchant.seo_description ?? ""}
              placeholder="Visas i Google och när länken delas."
            />
          </div>
          <div className="space-y-2">
            <Label>Delningsbild (Open Graph)</Label>
            <p className="text-xs text-muted-foreground">Ladda upp eller klistra in URL efter uppladdning.</p>
            <ImageSlot label="OG-bild" url={ogImage} onUpload={(f) => upload("og", f)} aspect="aspect-[1200/630]" uploading={uploading} />
          </div>
        </div>
      </details>

      {state?.error ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : null}
          Spara
        </Button>
      </div>
    </form>
  );
}

function ImageSlot({
  label,
  url,
  onUpload,
  aspect,
  uploading = false,
}: {
  label: string;
  url: string;
  onUpload: (file: File) => void;
  aspect: string;
  uploading?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <label
        className={`relative flex ${aspect} cursor-pointer items-center justify-center overflow-hidden rounded-md border border-dashed bg-secondary/40 hover:border-foreground`}
      >
        {url ? (
          <Image src={url} alt={label} fill className="object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-1 text-xs text-muted-foreground">
            {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
            <span>{uploading ? "Laddar upp…" : "Ladda upp"}</span>
          </div>
        )}
        <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])} />
      </label>
    </div>
  );
}
