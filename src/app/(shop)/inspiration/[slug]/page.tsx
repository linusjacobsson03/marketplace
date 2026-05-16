import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/server";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "";

const CATEGORY_LABELS: Record<string, string> = {
  inspiration: "Inspiration",
  tips: "Tips & Tricks",
  best_in_test: "Bäst i test",
  news: "Nyheter",
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const admin = createAdminClient();
  const { data } = await admin
    .from("blog_posts")
    .select("title, excerpt, cover_image_url")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!data) return { title: "Inspiration" };
  return {
    title: data.title,
    description: data.excerpt ?? undefined,
    openGraph: {
      title: data.title,
      description: data.excerpt ?? undefined,
      images: data.cover_image_url ? [data.cover_image_url] : undefined,
      type: "article",
    },
  };
}

export default async function InspirationPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const admin = createAdminClient();

  const { data: post } = await admin
    .from("blog_posts")
    .select("id, title, slug, content, cover_image_url, category, author_name, published_at")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!post) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    datePublished: post.published_at,
    author: { "@type": "Organization", name: post.author_name },
    publisher: { "@type": "Organization", name: "Nordmark", url: base },
    image: post.cover_image_url ?? undefined,
    url: `${base}/inspiration/${post.slug}`,
  };

  return (
    <article className="container max-w-3xl py-10 md:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <Link
        href="/inspiration"
        className="mb-8 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" /> Tillbaka till Inspiration
      </Link>

      <header className="mb-8">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {CATEGORY_LABELS[post.category] ?? post.category}
        </span>
        <h1 className="mt-2 font-display text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
          {post.title}
        </h1>
        <p className="mt-4 text-sm text-muted-foreground">
          {post.author_name}
          {post.published_at
            ? ` · ${new Date(post.published_at).toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric" })}`
            : ""}
        </p>
      </header>

      {post.cover_image_url && (
        <div className="relative mb-10 h-72 w-full overflow-hidden rounded-2xl bg-muted md:h-96">
          <Image src={post.cover_image_url} alt={post.title} fill priority className="object-cover" />
        </div>
      )}

      <div
        className="prose prose-neutral max-w-none prose-headings:font-display prose-headings:tracking-tight prose-a:text-primary"
        dangerouslySetInnerHTML={{ __html: post.content }}
      />
    </article>
  );
}
