import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import { revalidatePath } from "next/cache";
import { slugify } from "@/lib/utils";

async function publishPost(id: string) {
  "use server";
  const admin = createAdminClient();
  const { data: post } = await admin.from("blog_posts").select("title, slug").eq("id", id).maybeSingle();
  if (!post) return;

  let slug = post.slug || slugify(post.title);
  const { data: conflict } = await admin.from("blog_posts").select("id").eq("slug", slug).neq("id", id).maybeSingle();
  if (conflict) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

  await admin.from("blog_posts").update({
    status: "published",
    published_at: new Date().toISOString(),
    slug,
    updated_at: new Date().toISOString(),
  }).eq("id", id);

  revalidatePath("/inspiration");
  revalidatePath(`/inspiration/${slug}`);
  redirect("/admin/blog");
}

async function rejectPost(id: string) {
  "use server";
  const admin = createAdminClient();
  await admin.from("blog_posts").update({ status: "draft", updated_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/admin/blog");
  redirect("/admin/blog");
}

export default async function AdminBlogPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const admin = createAdminClient();

  const { data: post } = await admin
    .from("blog_posts")
    .select("id, title, slug, excerpt, content, category, cover_image_url, status, author_name, published_at, created_at")
    .eq("id", id)
    .maybeSingle();

  if (!post) notFound();

  const CATEGORY_LABELS: Record<string, string> = {
    inspiration: "Inspiration",
    tips: "Tips & Tricks",
    best_in_test: "Bäst i test",
    news: "Nyheter",
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/admin/blog" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4" /> Tillbaka
      </Link>

      <div className="rounded-xl border bg-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {CATEGORY_LABELS[post.category] ?? post.category}
            </span>
            <h1 className="mt-1 font-display text-2xl font-semibold">{post.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Av {post.author_name} · {new Date(post.created_at).toLocaleDateString("sv-SE")}
            </p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${post.status === "review" ? "bg-amber-100 text-amber-800" : post.status === "published" ? "bg-emerald-100 text-emerald-800" : "bg-muted text-muted-foreground"}`}>
            {post.status === "review" ? "Väntar granskning" : post.status === "published" ? "Publicerad" : "Utkast"}
          </span>
        </div>

        {post.excerpt && (
          <p className="mt-4 rounded-lg bg-muted/40 px-4 py-3 text-sm italic text-muted-foreground">
            {post.excerpt}
          </p>
        )}

        {post.cover_image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.cover_image_url} alt={post.title} className="mt-4 max-h-64 w-full rounded-lg object-cover" />
        )}

        <div
          className="prose prose-sm mt-6 max-w-none"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />
      </div>

      {post.status === "review" && (
        <div className="flex gap-3">
          <form action={publishPost.bind(null, post.id)}>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">
              Godkänn och publicera
            </Button>
          </form>
          <form action={rejectPost.bind(null, post.id)}>
            <Button type="submit" variant="outline" className="text-destructive">
              Avslå (skicka tillbaka som utkast)
            </Button>
          </form>
        </div>
      )}

      {post.status === "published" && (
        <p className="text-sm text-muted-foreground">
          Publicerad {post.published_at ? new Date(post.published_at).toLocaleDateString("sv-SE") : ""}
          {" · "}
          <Link href={`/inspiration/${post.slug}`} target="_blank" className="underline hover:text-foreground">
            Visa publikt
          </Link>
        </p>
      )}
    </div>
  );
}
