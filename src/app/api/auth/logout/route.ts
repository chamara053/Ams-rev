import { cookies } from "next/headers";
import { SESSION_COOKIE, USER_COOKIE } from "@/lib/session";

// The original Logout is a plain link back to the login page; the AMS session then times out
// on its own. We do the same, after dropping our copy of the session.
export async function GET(request: Request) {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete(USER_COOKIE);
  return Response.redirect(new URL("/login", request.url), 303);
}
