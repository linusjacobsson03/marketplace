/**
 * Generates a 512-dimensional CLIP image embedding via HuggingFace Inference API.
 * Model: openai/clip-vit-base-patch32
 * Requires env var: HF_TOKEN
 */

const HF_API = "https://api-inference.huggingface.co/models/openai/clip-vit-base-patch32";

export async function getImageEmbeddingFromBuffer(buffer: ArrayBuffer): Promise<number[] | null> {
  const token = process.env.HF_TOKEN;
  if (!token) return null;

  try {
    const res = await fetch(HF_API, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/octet-stream",
      },
      body: buffer,
    });

    if (!res.ok) return null;

    const data = await res.json();
    // HF returns [[f32, ...]] — one embedding per input
    const embedding: number[] = Array.isArray(data[0]) ? data[0] : data;
    if (!Array.isArray(embedding) || embedding.length !== 512) return null;
    return embedding;
  } catch {
    return null;
  }
}

export async function getImageEmbeddingFromUrl(imageUrl: string): Promise<number[] | null> {
  try {
    const res = await fetch(imageUrl);
    if (!res.ok) return null;
    const buffer = await res.arrayBuffer();
    return getImageEmbeddingFromBuffer(buffer);
  } catch {
    return null;
  }
}

/** Format a float32 embedding array as a Postgres vector literal: '[0.1,0.2,...]' */
export function formatPgVector(embedding: number[]): string {
  return "[" + embedding.join(",") + "]";
}
