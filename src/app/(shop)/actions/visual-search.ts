"use server";

import { createClient } from "@/lib/supabase/server";
import { getImageEmbeddingFromBuffer, formatPgVector } from "@/lib/embeddings";

export type VisualSearchProduct = {
  id: string;
  slug: string;
  title: string;
  base_price: number;
  currency: string;
  image_url: string | null;
  similarity: number;
};

export type VisualSearchResult =
  | { products: VisualSearchProduct[] }
  | { error: string };

export async function visualSearchAction(formData: FormData): Promise<VisualSearchResult> {
  const file = formData.get("image") as File | null;
  if (!file || file.size === 0) return { error: "Ingen bild vald" };

  if (!process.env.HF_TOKEN) {
    return { error: "Bildsökning ej konfigurerad — lägg till HF_TOKEN i .env.local" };
  }

  const buffer = await file.arrayBuffer();
  const embedding = await getImageEmbeddingFromBuffer(buffer);

  if (!embedding) {
    return { error: "Kunde inte analysera bilden. Försök igen." };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc("match_products", {
    query_embedding: formatPgVector(embedding),
    match_count: 20,
  });

  if (error) return { error: "Sökning misslyckades" };

  const products: VisualSearchProduct[] = (data ?? []).map((row: VisualSearchProduct) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    base_price: row.base_price,
    currency: row.currency,
    image_url: row.image_url,
    similarity: row.similarity,
  }));

  if (products.length === 0) {
    return { error: "Inga liknande produkter hittades. Produkter indexeras automatiskt när de sparas." };
  }

  return { products };
}
