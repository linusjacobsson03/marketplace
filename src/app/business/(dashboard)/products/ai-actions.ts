"use server";

import Anthropic from "@anthropic-ai/sdk";

export type AiProductInfo = {
  title?: string;
  description?: string;
  product_type?: string;
  tags?: string[];
  seo_title?: string;
  seo_description?: string;
};

export async function aiGenerateProductInfoAction(
  imageUrl: string,
): Promise<{ data?: AiProductInfo; error?: string }> {
  if (!process.env.ANTHROPIC_API_KEY) {
    return { error: "ANTHROPIC_API_KEY saknas i .env.local" };
  }
  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const response = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 800,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "url", url: imageUrl },
            },
            {
              type: "text",
              text: `You are helping fill in an e-commerce product listing for a Nordic fashion/lifestyle marketplace. Analyze this product image and return ONLY a valid JSON object — no markdown, no extra text:
{
  "title": "product name in English, max 60 chars",
  "description": "2-3 sentences about material, style, fit or use",
  "product_type": "one short type label e.g. T-Shirt, Dress, Jacket, Sneakers, Bag, Skincare",
  "tags": ["tag1", "tag2", "tag3"],
  "seo_title": "SEO title max 55 chars",
  "seo_description": "SEO meta description max 155 chars"
}`,
            },
          ],
        },
      ],
    });

    const raw = response.content[0]?.type === "text" ? response.content[0].text.trim() : "";
    const cleaned = raw.replace(/^```json\n?/, "").replace(/\n?```$/, "").trim();
    const data = JSON.parse(cleaned) as AiProductInfo;
    return { data };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "AI-begäran misslyckades" };
  }
}
