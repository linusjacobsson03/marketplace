"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

type Img = { id: string; url: string; alt_text: string | null };

export function ProductGallery({ images, title }: { images: Img[]; title: string }) {
  const [active, setActive] = useState(0);
  if (images.length === 0) {
    return (
      <div className="aspect-[4/5] w-full rounded-xl bg-secondary" />
    );
  }

  const main = images[active];

  return (
    <div className="grid gap-3 md:grid-cols-[88px_1fr]">
      <div className="order-2 flex gap-2 overflow-x-auto md:order-1 md:flex-col md:overflow-y-auto md:pr-1">
        {images.map((img, idx) => (
          <button
            key={img.id}
            type="button"
            onClick={() => setActive(idx)}
            className={cn(
              "relative aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-md border md:w-full transition-colors cursor-pointer",
              idx === active ? "border-foreground" : "border-transparent hover:border-border",
            )}
          >
            <Image src={img.url} alt={img.alt_text ?? title} fill sizes="88px" className="object-cover" />
          </button>
        ))}
      </div>
      <div className="order-1 md:order-2">
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-secondary">
          <Image
            src={main.url}
            alt={main.alt_text ?? title}
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
      </div>
    </div>
  );
}
