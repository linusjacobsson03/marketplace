"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RichTextEditor } from "@/components/editor/rich-text-editor";
import { saveBlogPostAction } from "./actions";

const CATEGORIES = [
  { value: "inspiration", label: "Inspiration" },
  { value: "tips", label: "Tips & Tricks" },
  { value: "best_in_test", label: "Bäst i test" },
  { value: "news", label: "Nyheter" },
];

interface PostFormProps {
  postId?: string;
  initialData?: {
    title: string;
    excerpt: string;
    content: string;
    category: string;
    cover_image_url: string;
  };
}

export function PostForm({ postId, initialData }: PostFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [submitType, setSubmitType] = useState<"draft" | "review">("draft");
  const [error, setError] = useState<string | null>(null);
  const [content, setContent] = useState(initialData?.content ?? "");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set("content", content);
    if (submitType === "review") formData.set("submit_review", "1");

    startTransition(async () => {
      const result = await saveBlogPostAction(formData, postId);
      if (result.error) {
        setError(result.error);
      } else {
        router.push("/business/inspiration");
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-1.5">
        <Label htmlFor="title">Titel *</Label>
        <Input id="title" name="title" defaultValue={initialData?.title} required disabled={pending} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="excerpt">Sammanfattning (visas i listan)</Label>
        <Textarea
          id="excerpt"
          name="excerpt"
          rows={2}
          defaultValue={initialData?.excerpt}
          placeholder="Kort beskrivning av inlägget..."
          disabled={pending}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="cover_image_url">Omslagsbild (URL)</Label>
        <Input
          id="cover_image_url"
          name="cover_image_url"
          type="url"
          defaultValue={initialData?.cover_image_url}
          placeholder="https://..."
          disabled={pending}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="category">Kategori</Label>
        <select
          id="category"
          name="category"
          defaultValue={initialData?.category ?? "inspiration"}
          disabled={pending}
          className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
        >
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label>Innehåll *</Label>
        <RichTextEditor value={content} onChange={setContent} placeholder="Skriv ditt inlägg här..." />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex gap-3">
        <Button
          type="submit"
          variant="outline"
          disabled={pending}
          onClick={() => setSubmitType("draft")}
        >
          Spara utkast
        </Button>
        <Button
          type="submit"
          disabled={pending}
          onClick={() => setSubmitType("review")}
        >
          {pending ? "Skickar..." : "Skicka för granskning"}
        </Button>
      </div>
    </form>
  );
}
