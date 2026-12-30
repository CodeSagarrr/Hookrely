/*
 * Protects dashboard routes with the HttpOnly session cookie.
 * Signed-in visitors skip the public auth pages and continue to events.
 * Static assets and same-origin API requests bypass this route guard.
 */
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has("hr_session");
  const path = request.nextUrl.pathname;
  const isAuthPage = path === "/login" || path === "/signup";
  if (isAuthPage && hasSession)
    return NextResponse.redirect(new URL("/events", request.url));
  if (!isAuthPage && !hasSession)
    return NextResponse.redirect(new URL("/login", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
