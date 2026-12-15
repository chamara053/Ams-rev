import "server-only";
import { cookies } from "next/headers";
import type { SessionUser } from "@/types/ams";

// Both cookies are httpOnly, so page scripts never see the AMS session.
// Neither has an expiry: like the original's ASP.NET cookie, they end with the browser session.
export const SESSION_COOKIE = "ams_session";
export const USER_COOKIE = "ams_user";

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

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
