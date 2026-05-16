import Link from "next/link";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import type { Category } from "@/lib/supabase/types";
import type { CategoryTree } from "@/lib/queries/catalog";

export function MegaMenuNav({ tree }: { tree: CategoryTree }) {
  return (
    <nav className="hidden h-12 items-center md:flex" aria-label="Huvudkategorier">
      <ul className="flex h-full items-center">
        {tree.roots.map((root) => (
          <MegaMenuItem key={root.id} root={root} tree={tree} />
        ))}
        <li className="h-full">
          <Link
            href="/inspiration"
            className="flex h-full items-center px-4 text-[13px] font-semibold uppercase tracking-wide text-foreground transition-colors hover:text-primary"
          >
            Inspiration
          </Link>
        </li>
      </ul>
    </nav>
  );
}

function MegaMenuItem({ root, tree }: { root: Category; tree: CategoryTree }) {
  const children = tree.byParent.get(root.id) ?? [];

  return (
    <li className="group/menu relative h-full">
      <Link
        href={`/c/${root.slug}`}
        className="flex h-full items-center gap-1 px-4 text-[13px] font-semibold uppercase tracking-wide text-foreground transition-colors hover:text-primary"
      >
        {root.name}
        {children.length > 0 ? <ChevronDown className="h-3 w-3 opacity-60" /> : null}
      </Link>

      {children.length > 0 ? (
        <div className="invisible absolute left-1/2 top-full z-50 w-screen max-w-[1100px] -translate-x-1/2 -translate-y-1 opacity-0 transition-all duration-150 group-hover/menu:visible group-hover/menu:translate-y-0 group-hover/menu:opacity-100">
          <div className="mx-4 overflow-hidden rounded-b-xl border border-t-0 bg-background shadow-2xl">
            <div className="grid grid-cols-12 gap-0">
              <div className="col-span-9 grid grid-cols-4 gap-x-8 gap-y-8 p-8">
                {children.map((child) => {
                  const grandchildren = tree.byParent.get(child.id) ?? [];
                  return (
                    <div key={child.id}>
                      <Link
                        href={`/c/${child.slug}`}
                        className="block font-display text-sm font-semibold tracking-tight underline-offset-4 hover:underline"
                      >
                        {child.name}
                      </Link>
                      {grandchildren.length > 0 ? (
                        <ul className="mt-3 space-y-2">
                          {grandchildren.map((g) => (
                            <li key={g.id}>
                              <Link
                                href={`/c/${g.slug}`}
                                className="text-[13px] text-muted-foreground transition-colors hover:text-foreground"
                              >
                                {g.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {root.image_url ? (
                <Link
                  href={`/c/${root.slug}`}
                  className="relative col-span-3 hidden overflow-hidden lg:block"
                >
                  <Image
                    src={root.image_url}
                    alt={root.name}
                    fill
                    sizes="320px"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                    <p className="text-xs uppercase tracking-[0.2em] opacity-80">Shoppa</p>
                    <p className="mt-1 font-display text-xl font-semibold">Allt inom {root.name}</p>
                    <p className="mt-2 text-sm underline-offset-4 group-hover/menu:underline">
                      Upptäck →
                    </p>
                  </div>
                </Link>
              ) : (
                <div className="col-span-3 hidden bg-muted/40 p-8 lg:flex lg:flex-col lg:justify-end">
                  <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Shoppa</p>
                  <p className="mt-2 font-display text-2xl font-semibold tracking-tight">
                    Allt inom {root.name}
                  </p>
                  <Link
                    href={`/c/${root.slug}`}
                    className="mt-3 inline-block text-sm font-medium underline-offset-4 hover:underline"
                  >
                    Bläddra hela kategorin →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </li>
  );
}

export function MobileCategoryNav({ tree }: { tree: CategoryTree }) {
  return (
    <div className="flex flex-col">
      {tree.roots.map((root) => {
        const children = tree.byParent.get(root.id) ?? [];
        return (
          <details key={root.id} className="border-b border-border/60 group">
            <summary className="flex cursor-pointer list-none items-center justify-between px-6 py-4 text-base font-semibold hover:bg-secondary">
              <Link href={`/c/${root.slug}`} className="flex-1">
                {root.name}
              </Link>
              {children.length > 0 ? (
                <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
              ) : null}
            </summary>
            {children.length > 0 ? (
              <div className="bg-muted/30 px-2 pb-3">
                {children.map((child) => {
                  const grandchildren = tree.byParent.get(child.id) ?? [];
                  return (
                    <details key={child.id} className="group/sub border-t border-border/40">
                      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium hover:bg-background">
                        <Link href={`/c/${child.slug}`} className="flex-1">
                          {child.name}
                        </Link>
                        {grandchildren.length > 0 ? (
                          <ChevronDown className="h-3 w-3 transition-transform group-open/sub:rotate-180" />
                        ) : null}
                      </summary>
                      {grandchildren.length > 0 ? (
                        <ul className="bg-background/60 pb-2">
                          {grandchildren.map((g) => (
                            <li key={g.id}>
                              <Link
                                href={`/c/${g.slug}`}
                                className="block px-7 py-2 text-sm text-muted-foreground hover:text-foreground"
                              >
                                {g.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </details>
                  );
                })}
              </div>
            ) : null}
          </details>
        );
      })}
    </div>
  );
}
