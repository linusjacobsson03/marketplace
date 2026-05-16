import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default async function AdminBlogPage() {
  const admin = createAdminClient();

  const { data: posts } = await admin
    .from("blog_posts")
    .select("id, title, category, status, author_name, created_at, published_at")
    .order("created_at", { ascending: false });

  const reviewPosts = (posts ?? []).filter((p) => p.status === "review");
  const otherPosts = (posts ?? []).filter((p) => p.status !== "review");

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Blogginlägg</h1>

      {reviewPosts.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-amber-700">
            Väntar på granskning ({reviewPosts.length})
          </h2>
          <div className="divide-y rounded-xl border bg-card">
            {reviewPosts.map((post) => (
              <PostRow key={post.id} post={post} highlight />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Alla inlägg</h2>
        {otherPosts.length === 0 && reviewPosts.length === 0 ? (
          <p className="text-sm text-muted-foreground">Inga inlägg än.</p>
        ) : (
          <div className="divide-y rounded-xl border bg-card">
            {otherPosts.map((post) => (
              <PostRow key={post.id} post={post} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function PostRow({
  post,
  highlight,
}: {
  post: { id: string; title: string; category: string; status: string; author_name: string; created_at: string; published_at: string | null };
  highlight?: boolean;
}) {
  const STATUS_LABELS: Record<string, string> = { draft: "Utkast", review: "Granskning", published: "Publicerad" };

  return (
    <div className={`flex items-center justify-between gap-4 px-5 py-4 ${highlight ? "bg-amber-50/50" : ""}`}>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{post.title}</p>
        <p className="text-xs text-muted-foreground">
          {post.author_name} · {new Date(post.created_at).toLocaleDateString("sv-SE")}
        </p>
      </div>
      <Badge variant={post.status === "published" ? "default" : "secondary"}>
        {STATUS_LABELS[post.status] ?? post.status}
      </Badge>
      <Button size="sm" variant={highlight ? "default" : "outline"} asChild>
        <Link href={`/admin/blog/${post.id}`}>{highlight ? "Granska" : "Visa"}</Link>
      </Button>
    </div>
  );
}
