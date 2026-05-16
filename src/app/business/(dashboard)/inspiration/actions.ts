"use server";

import { createAdminClient } from "@/lib/supabase/server";
import { getMerchantForUser } from "@/lib/auth";
import { slugify } from "@/lib/utils";

export type BlogActionResult = { error?: string; id?: string };

export async function saveBlogPostAction(
  formData: FormData,
  postId?: string,
): Promise<BlogActionResult> {
  const merchant = await getMerchantForUser();
  if (!merchant) return { error: "Inte inloggad" };

  const title = (formData.get("title") as string ?? "").trim();
  const excerpt = (formData.get("excerpt") as string ?? "").trim();
  const content = (formData.get("content") as string ?? "").trim();
  const category = (formData.get("category") as string ?? "inspiration").trim();
  const cover_image_url = (formData.get("cover_image_url") as string ?? "").trim() || null;
  const submitForReview = formData.get("submit_review") === "1";

  if (!title) return { error: "Titel krävs" };
  if (!content || content === "<p></p>") return { error: "Innehåll krävs" };

  const admin = createAdminClient();

  if (postId) {
    // Edit existing — verify ownership
    const { data: existing } = await admin
      .from("blog_posts")
      .select("id, author_merchant_id, status")
      .eq("id", postId)
      .maybeSingle();

    if (!existing || existing.author_merchant_id !== merchant.id) return { error: "Ej behörig" };
    if (existing.status === "published") return { error: "Publicerade inlägg kan inte redigeras" };

    await admin.from("blog_posts").update({
      title,
      excerpt: excerpt || null,
      content,
      category,
      cover_image_url,
      status: submitForReview ? "review" : "draft",
      updated_at: new Date().toISOString(),
    }).eq("id", postId);

    return { id: postId };
  }

  // New post
  let slug = slugify(title);
  const { data: conflict } = await admin.from("blog_posts").select("id").eq("slug", slug).maybeSingle();
  if (conflict) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

  const { data: created, error } = await admin
    .from("blog_posts")
    .insert({
      title,
      slug,
      excerpt: excerpt || null,
      content,
      category,
      cover_image_url,
      author_merchant_id: merchant.id,
      author_name: merchant.store_name,
      status: submitForReview ? "review" : "draft",
    })
    .select("id")
    .single();

  if (error || !created) return { error: "Kunde inte spara inlägget" };
  return { id: created.id };
}

export async function deleteBlogPostAction(postId: string): Promise<BlogActionResult> {
  const merchant = await getMerchantForUser();
  if (!merchant) return { error: "Inte inloggad" };

  const admin = createAdminClient();
  const { error } = await admin
    .from("blog_posts")
    .delete()
    .eq("id", postId)
    .eq("author_merchant_id", merchant.id)
    .neq("status", "published");

  if (error) return { error: "Kunde inte ta bort inlägget" };
  return {};
}
