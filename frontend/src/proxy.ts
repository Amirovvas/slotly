import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "slotly_session";
const GUEST_PAGES = ["/register", "/login", "/terms", "/privacy"];
const AUTH_PAGES = ["/login", "/register"];

const isGuestPage = (pathname: string) => GUEST_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

export function proxy(request: NextRequest) {
  const signedIn = request.cookies.has(SESSION_COOKIE);
  const { pathname, search } = request.nextUrl;

  if (!signedIn && !isGuestPage(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/register";
    url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  if (signedIn && AUTH_PAGES.includes(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/account";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|images/|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|txt|xml)$).*)"],
};
