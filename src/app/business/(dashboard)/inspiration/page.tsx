import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus, FileEdit, Clock, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getMerchantForUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";

const STATUS_LABELS: Record<string, string> = {
  draft: "Utkast",
  review: "Under granskning",
  published: "Publicerad",
};

const STATUS_ICONS: Record<string, React.ReactNode> = {
  draft: <FileEdit className="h-3.5 w-3.5" />,
  review: <Clock className="h-3.5 w-3.5" />,
  published: <CheckCircle2 className="h-3.5 w-3.5" />,
};

export default async function MerchantInspirationPage() {
  const merchant = await getMerchantForUser();
  if (!merchant) redirect("/business/dashboard");

  const admin = createAdminClient();
  const { data: posts } = await admin
    .from("blog_posts")
    .select("id, title, category, status, published_at, created_at")
    .eq("author_merchant_id", merchant.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Inspiration & Blogg</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Skriv inlägg om er butik, produkttips, bäst i test och inspiration.
            Ditt inlägg granskas av Nordmark innan det publiceras.
          </p>
        </div>
        <Button asChild>
          <Link href="/business/inspiration/new">
            <Plus className="h-4 w-4" /> Nytt inlägg
          </Link>
        </Button>
      </div>

      {!posts || posts.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-muted/20 py-20 text-center">
          <FileEdit className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-4 font-medium">Inga inlägg än</p>
          <p className="mt-1 text-sm text-muted-foreground">Dela med er kunskap och inspirera Nordmarks shoppare.</p>
          <Button asChild className="mt-6">
            <Link href="/business/inspiration/new">Skriv ditt första inlägg</Link>
          </Button>
        </div>
      ) : (
        <div className="divide-y rounded-xl border bg-card">
          {posts.map((post) => (
            <div key={post.id} className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{post.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {post.category === "best_in_test" ? "Bäst i test" : post.category}
                  {" · "}
                  {post.published_at
                    ? `Publicerad ${new Date(post.published_at).toLocaleDateString("sv-SE")}`
                    : `Skapad ${new Date(post.created_at).toLocaleDateString("sv-SE")}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Badge
                  variant={post.status === "published" ? "default" : "secondary"}
                  className="gap-1"
                >
                  {STATUS_ICONS[post.status]}
                  {STATUS_LABELS[post.status] ?? post.status}
                </Badge>
                {post.status !== "published" && (
                  <Button size="sm" variant="ghost" asChild>
                    <Link href={`/business/inspiration/${post.id}`}>Redigera</Link>
                  </Button>
                )}
                {post.status === "published" && (
                  <Button size="sm" variant="ghost" asChild>
                    <Link href={`/inspiration/${post.id}`} target="_blank">Visa</Link>
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
