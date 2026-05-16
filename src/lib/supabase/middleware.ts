import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin/foretag")) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin";
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/foretag")) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  // Legacy Swedish URL → English redirects
  const legacyPaths: [string, string][] = [
    ["/handlare", "/business"],
    ["/varukorg", "/cart"],
    ["/konto", "/account"],
    ["/registrera", "/register"],
    ["/sok", "/search"],
    ["/kassa", "/checkout"],
  ];
  for (const [old, to] of legacyPaths) {
    if (pathname === old || pathname.startsWith(old + "/")) {
      const url = request.nextUrl.clone();
      url.pathname = pathname.replace(old, to);
      return NextResponse.redirect(url, { status: 301 });
    }
  }
  if (pathname.startsWith("/butik/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace("/butik/", "/store/");
    return NextResponse.redirect(url, { status: 301 });
  }

  const requireAuth =
    pathname.startsWith("/business/")
    || pathname.startsWith("/admin")
    || pathname.startsWith("/account")
    || pathname.startsWith("/checkout");

  if (requireAuth && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Block suspended accounts (skip the blocked page itself to avoid redirect loop)
  if (user && pathname !== "/blocked") {
    const { data: profile } = await supabase
      .from("profiles")
      .select("blocked")
      .eq("id", user.id)
      .maybeSingle();
    if (profile?.blocked) {
      const url = request.nextUrl.clone();
      url.pathname = "/blocked";
      return NextResponse.redirect(url);
    }
  }

  return response;
}
