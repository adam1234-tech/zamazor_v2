import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "zamazor_session";

/**
 * NOTE: Middleware performs lightweight UX redirects only for /admin/** pages.
 * Edge middleware cannot query PostgreSQL for role verification.
 * Therefore EVERY /admin page, Server Action, and /api/admin/** route handler
 * MUST explicitly call `requireAdmin()` against the database.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/admin") &&
    pathname !== "/admin/login"
  ) {
    const hasSessionCookie = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);
    if (!hasSessionCookie) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  const response = NextResponse.next();
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
