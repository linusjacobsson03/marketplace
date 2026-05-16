import Link from "next/link";
import { Heart, Menu, ShoppingBag, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { SearchBar } from "@/components/layout/search-bar";
import { CartIndicator } from "@/components/cart/cart-indicator";
import { MegaMenuNav, MobileCategoryNav } from "@/components/layout/mega-menu";
import { getCategoryTree } from "@/lib/queries/catalog";
import { getMerchantForUser, getProfile } from "@/lib/auth";

export async function SiteHeader() {
  const [tree, profile, merchant] = await Promise.all([getCategoryTree(), getProfile(), getMerchantForUser()]);
  const isMerchant = profile?.role === "merchant" && !!merchant;

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      {/* Top utility bar */}
      <div className="hidden border-b border-border/60 bg-secondary/40 md:block">
        <div className="container flex h-9 items-center justify-between text-xs text-muted-foreground">
          <span>Fri frakt över 500 kr · 30 dagars öppet köp</span>
          <div className="flex items-center gap-4">
            <Link href="/kundservice" className="hover:text-foreground">
              Kundservice
            </Link>
            <Link
              href="/business"
              className="inline-flex items-center rounded-sm bg-foreground px-3 py-1 text-xs font-semibold tracking-wide text-background hover:bg-foreground/85"
            >
              Business
            </Link>
          </div>
        </div>
      </div>

      {/* Main nav bar */}
      <div className="container flex h-16 items-center gap-4">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Öppna meny">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80 overflow-y-auto p-0">
            <SheetHeader className="border-b px-6 py-4">
              <SheetTitle className="text-left font-display text-xl">Nordmark</SheetTitle>
            </SheetHeader>
            <MobileCategoryNav tree={tree} />
            <div className="border-t p-4">
              {isMerchant ? (
                <Button asChild className="w-full" variant="outline">
                  <Link href="/business/dashboard">Business panel</Link>
                </Button>
              ) : (
                <Button asChild className="w-full bg-foreground text-background hover:bg-foreground/85">
                  <Link href="/business">Business</Link>
                </Button>
              )}
            </div>
            <div className="border-t">
              <Link href="/account" className="block px-6 py-4 text-base font-medium hover:bg-secondary">
                My account
              </Link>
              <Link href="/inspiration" className="block px-6 py-4 text-base font-medium hover:bg-secondary">
                Inspiration
              </Link>
              <Link href="/kundservice" className="block px-6 py-4 text-base font-medium hover:bg-secondary">
                Kundservice
              </Link>
            </div>
          </SheetContent>
        </Sheet>

        <Link href="/" className="font-display text-2xl font-bold tracking-tight">
          Nordmark
        </Link>

        <div className="ml-auto flex items-center gap-1 md:gap-2">
          <div className="hidden w-72 lg:block">
            <SearchBar />
          </div>

          <Button variant="ghost" size="icon" asChild aria-label="My account">
            <Link href={profile ? "/account" : "/login"}>
              <User className="h-5 w-5" />
            </Link>
          </Button>

          <Button variant="ghost" size="icon" asChild aria-label="Favorites" className="hidden sm:inline-flex">
            <Link href="/account/favorites">
              <Heart className="h-5 w-5" />
            </Link>
          </Button>

          <Button variant="ghost" size="icon" asChild aria-label="Cart" className="relative">
            <Link href="/cart">
              <ShoppingBag className="h-5 w-5" />
              <CartIndicator />
            </Link>
          </Button>
        </div>
      </div>

      {/* Category mega-menu */}
      <div className="hidden border-t md:block">
        <div className="container">
          <MegaMenuNav tree={tree} />
        </div>
      </div>

      <div className="border-t bg-background px-4 py-3 lg:hidden">
        <SearchBar />
      </div>
    </header>
  );
}
