import { NextResponse, type NextRequest } from "next/server";

// Quick check only: sends visitors without a session cookie to the login page.
// The gateway still answers 401 when the AMS session itself has expired.
// (Cookie name kept in step with SESSION_COOKIE in lib/session.ts.)
export function proxy(request: NextRequest) {
  if (!request.cookies.has("ams_session")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: "/dashboard/:path*",
};
