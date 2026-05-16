import { redirect, notFound } from "next/navigation";
import { getMerchantForUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { PostForm } from "../post-form";

export default async function EditInspirationPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const merchant = await getMerchantForUser();
  if (!merchant) redirect("/business/dashboard");

  const admin = createAdminClient();
  const { data: post } = await admin
    .from("blog_posts")
    .select("id, title, excerpt, content, category, cover_image_url, status, author_merchant_id")
    .eq("id", id)
    .maybeSingle();

  if (!post || post.author_merchant_id !== merchant.id) notFound();
  if (post.status === "published") redirect("/business/inspiration");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Redigera inlägg</h1>
        {post.status === "review" && (
          <p className="mt-1 text-sm text-amber-700">
            Inlägget är under granskning. Du kan fortfarande göra ändringar.
          </p>
        )}
      </div>
      <PostForm
        postId={post.id}
        initialData={{
          title: post.title,
          excerpt: post.excerpt ?? "",
          content: post.content,
          category: post.category,
          cover_image_url: post.cover_image_url ?? "",
        }}
      />
    </div>
  );
}
