import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refreshes the Supabase session cookie and routes by sign-in state:
 * - signed out → every page except the ones below sends the visitor to /register
 *   (the product requires an account before browsing);
 * - signed in → /login and /register send them to their area (/account).
 * UX routing only — the Express API verifies the token and permissions on every request.
 */
// Pages a signed-out visitor may open: sign-in flows, and the legal pages the sign-up form links to.
const GUEST_PAGES = ["/register", "/login", "/forgot-password", "/reset-password", "/verify-email", "/terms", "/privacy"];
const AUTH_PAGES = ["/login", "/register"];

const isGuestPage = (pathname: string) => GUEST_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // getClaims() validates the JWT (and refreshes an expiring session).
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  if (!signedIn && !isGuestPage(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/register";
    // Remember where they were going (used by the login form if they already have an account).
    url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  if (signedIn && AUTH_PAGES.includes(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/account";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  // Every page, but not Next internals, image optimisation, metadata files or public assets
  // (otherwise the redirect would also block CSS, JS and images).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|images/|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|txt|xml)$).*)"],
};
