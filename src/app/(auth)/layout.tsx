import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-secondary/30">
      <div className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-10">
        <Link href="/" className="font-display text-2xl font-bold tracking-tight">
          Nordmark
        </Link>
        <div className="mt-12">{children}</div>
      </div>
    </div>
  );
}
