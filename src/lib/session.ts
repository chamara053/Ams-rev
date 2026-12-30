import "server-only";
import { cookies } from "next/headers";
import type { SessionUser } from "@/types/ams";

// Both cookies are httpOnly, so page scripts never see the AMS session.
// Neither has an expiry: like the original's ASP.NET cookie, they end with the browser session.
export const SESSION_COOKIE = "ams_session";
export const USER_COOKIE = "ams_user";

// Browsers drop Secure cookies on plain HTTP (except on localhost), so nobody could stay signed in
// on a server without HTTPS. AMS_ALLOW_HTTP_COOKIES=true allows that case; it is off by default
// because the session then crosses the network unencrypted.
const secureCookies = process.env.NODE_ENV === "production" && process.env.AMS_ALLOW_HTTP_COOKIES !== "true";

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: secureCookies,
  path: "/",
};

/**
 * Sends the browser to the login page. The address is relative on purpose: `next start` reports
 * request.url as localhost, so an address built from it would leave the server the user is on.
 */
export function redirectToLogin(): Response {
  return new Response(null, { status: 303, headers: { Location: "/login" } });
}

/** The AMS cookies ("name=value; name=value") saved at sign-in, or null when signed out. */
export async function getAmsCookieJar(): Promise<string | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  return value ? decodeURIComponent(value) : null;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const value = (await cookies()).get(USER_COOKIE)?.value;
  if (!value) return null;
  try {
    return JSON.parse(decodeURIComponent(value)) as SessionUser;
  } catch {
    return null;
  }
}
