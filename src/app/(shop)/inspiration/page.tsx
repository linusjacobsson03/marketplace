import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Inspiration & Tips",
  description: "Inspiration, stilguider, bäst-i-test och modeinspo från Nordmark och våra handlare.",
};

const CATEGORY_LABELS: Record<string, string> = {
  inspiration: "Inspiration",
  tips: "Tips & Tricks",
  best_in_test: "Bäst i test",
  news: "Nyheter",
};

export default async function InspirationPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const sp = await searchParams;
  const admin = createAdminClient();

  let query = admin
    .from("blog_posts")
    .select("id, title, slug, excerpt, cover_image_url, category, author_name, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false });

  if (sp.category) {
    query = query.eq("category", sp.category);
  }

  const { data: posts } = await query;

  return (
    <div className="container py-10 md:py-16">
      <div className="mb-10 text-center">
        <h1 className="font-display text-4xl font-semibold tracking-tight md:text-5xl">Inspiration</h1>
        <p className="mt-3 text-muted-foreground">
          Stilguider, tips och bäst-i-test från oss och våra handlare
        </p>
      </div>

      {/* Category filter */}
      <div className="mb-8 flex flex-wrap justify-center gap-2">
        {[null, "inspiration", "tips", "best_in_test", "news"].map((cat) => (
          <Link
            key={cat ?? "all"}
            href={cat ? `/inspiration?category=${cat}` : "/inspiration"}
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
              sp.category === cat || (!sp.category && !cat)
                ? "border-foreground bg-foreground text-background"
                : "hover:border-foreground/40"
            }`}
          >
            {cat ? CATEGORY_LABELS[cat] : "Alla"}
          </Link>
        ))}
      </div>

      {!posts || posts.length === 0 ? (
        <p className="py-20 text-center text-muted-foreground">Inga inlägg publicerade än.</p>
      ) : (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <Link
              key={post.id}
              href={`/inspiration/${post.slug}`}
              className="group overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-md"
            >
              {post.cover_image_url ? (
                <div className="relative h-52 overflow-hidden bg-muted">
                  <Image
                    src={post.cover_image_url}
                    alt={post.title}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              ) : (
                <div className="h-52 bg-gradient-to-br from-secondary to-muted" />
              )}
              <div className="p-5">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {CATEGORY_LABELS[post.category] ?? post.category}
                </span>
                <h2 className="mt-2 font-display text-xl font-semibold leading-snug tracking-tight group-hover:text-primary">
                  {post.title}
                </h2>
                {post.excerpt && (
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{post.excerpt}</p>
                )}
                <p className="mt-4 text-xs text-muted-foreground">
                  {post.author_name}
                  {post.published_at
                    ? ` · ${new Date(post.published_at).toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric" })}`
                    : ""}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
