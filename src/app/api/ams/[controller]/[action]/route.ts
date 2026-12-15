import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { isGetAction, isLockedAction, isPostAction } from "@/services/ams/actions";
import { callAms } from "@/services/ams/server";
import { WriteBlockedError, writeBlockedResponse, writesEnabled } from "@/services/ams/writeProtection";
import { toOriginalPage } from "@/lib/routes";
import { getAmsCookieJar, SESSION_COOKIE, sessionCookieOptions, USER_COOKIE } from "@/lib/session";

// Gateway to the original MVC actions. The body and response pass through untouched;
// only the AMS session cookie is added on the way out. Operations that can change data are
// refused here, and again in callAms, unless an approved test server is configured.

type Context = RouteContext<"/api/ams/[controller]/[action]">;

const expiredResponse = () =>
  Response.json(
    { isSuccess: false, errorShow: null, errorMessage: "Session expired", exceptionDetail: null, dataBundle: null },
    { status: 401 },
  );

async function endSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete(USER_COOKIE);
}

async function saveCookieJar(previous: string, next: string) {
  if (next && next !== previous) {
    (await cookies()).set(SESSION_COOKIE, encodeURIComponent(next), sessionCookieOptions);
  }
}

export async function POST(request: NextRequest, context: Context) {
  const { controller, action } = await context.params;
  const path = `${controller}/${action}`;
  if (isLockedAction(path) && !(await writesEnabled())) {
    console.warn(`[AMS write lock] refused ${request.method} ${path}`);
    return writeBlockedResponse();
  }
  if (!isPostAction(path)) return new Response(null, { status: 404 });

  const jar = await getAmsCookieJar();
  if (!jar) return expiredResponse();

  try {
    const outcome = await callAms({
      method: "POST",
      path,
      body: await request.arrayBuffer(),
      contentType: request.headers.get("content-type"),
      cookieJar: jar,
      expectJson: true,
      // Our page that made the call (the browser's Referer to us) -> the matching original page.
      page: toOriginalPage(request.headers.get("referer")),
    });

    if (outcome.kind === "expired") {
      await endSession();
      return expiredResponse();
    }

    await saveCookieJar(jar, outcome.cookieJar);
    return new Response(await outcome.response.text(), {
      status: outcome.response.status,
      headers: { "Content-Type": outcome.response.headers.get("content-type") ?? "application/json" },
    });
  } catch (error) {
    if (error instanceof WriteBlockedError) return writeBlockedResponse();
    return Response.json({ error: "AMS server could not be reached" }, { status: 502 });
  }
}

// The document actions are opened as pages, so an expired session goes to the login page, as on
// the original, instead of showing the JSON answer in the tab.
const toLogin = (request: NextRequest) => Response.redirect(new URL("/login", request.url), 303);

// The document actions (the only GETs); the attached file is streamed through.
export async function GET(request: NextRequest, context: Context) {
  const { controller, action } = await context.params;
  const path = `${controller}/${action}`;
  if (isLockedAction(path) && !(await writesEnabled())) {
    console.warn(`[AMS write lock] refused ${request.method} ${path}`);
    return writeBlockedResponse();
  }
  if (!isGetAction(path)) return new Response(null, { status: 404 });

  const jar = await getAmsCookieJar();
  if (!jar) return toLogin(request);

  try {
    const outcome = await callAms({
      method: "GET",
      path,
      search: request.nextUrl.search,
      cookieJar: jar,
      expectJson: false,
      page: toOriginalPage(request.headers.get("referer")),
    });

    if (outcome.kind === "expired") {
      await endSession();
      return toLogin(request);
    }

    await saveCookieJar(jar, outcome.cookieJar);
    const headers = new Headers();
    for (const name of ["content-type", "content-disposition", "content-length"]) {
      const value = outcome.response.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(outcome.response.body, { status: outcome.response.status, headers });
  } catch (error) {
    if (error instanceof WriteBlockedError) return writeBlockedResponse();
    return Response.json({ error: "AMS server could not be reached" }, { status: 502 });
  }
}
