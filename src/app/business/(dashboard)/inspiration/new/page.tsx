import { redirect } from "next/navigation";
import { getMerchantForUser } from "@/lib/auth";
import { PostForm } from "../post-form";

export default async function NewInspirationPostPage() {
  const merchant = await getMerchantForUser();
  if (!merchant) redirect("/business/dashboard");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Nytt inlägg</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Spara som utkast och skicka för granskning när du är klar. Nordmark publicerar inlägget efter godkännande.
        </p>
      </div>
      <PostForm />
    </div>
  );
}
