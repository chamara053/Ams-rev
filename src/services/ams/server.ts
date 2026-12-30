import "server-only";
import type { AmsFailure } from "./failures";
import { assertAllowed, WriteBlockedError } from "./writeProtection";

// Talks to the original AMS server from our server. Pages never call AMS directly:
// the AMS session cookie only lives here and in our httpOnly cookie.

function baseUrl(): string {
  const value = process.env.AMS_BASE_URL;
  if (!value) {
    throw new Error("AMS_BASE_URL is not set. Add it to .env.local, e.g. http://host:port/AMSCEB");
  }
  return value.replace(/\/$/, "");
}

export type AmsCallOutcome =
  | { kind: "ok"; response: Response; cookieJar: string }
  | { kind: "expired" };

/** For the pages and the sign-in, where the user waits with nothing on the screen. */
export const PAGE_TIME_LIMIT = 30;

/** The limit for everything else; long reports take a while. ASP.NET itself stops after 110 seconds. */
function defaultTimeLimit(): number {
  const seconds = Number(process.env.AMS_TIMEOUT_SECONDS);
  return seconds > 0 ? seconds : 120;
}

interface AmsCallOptions {
  method: "GET" | "POST";
  /** Path after /AMSCEB, e.g. "Process/UsersRequested". */
  path: string;
  search?: string;
  body?: BodyInit;
  contentType?: string | null;
  cookieJar?: string | null;
  /** JSON actions answer with JSON; anything else means AMS sent its login page. */
  expectJson: boolean;
  /**
   * The original page this request comes from, e.g. "Report/weeklytimecardreport". AMS answers
   * data actions only when the Referer is one of its pages (otherwise "Session is expired."),
   * so every call says which original page it belongs to, as the browser did.
   */
  page?: string;
  /** Seconds to wait for the whole answer. */
  timeLimit?: number;
  /** The body is passed on as it arrives (files), so the limit covers only the wait for its start. */
  streamed?: boolean;
}

/** Names the failure behind an error thrown by callAms or while reading its response. */
export function failureOf(error: unknown): AmsFailure {
  return error instanceof Error && error.name === "TimeoutError" ? "timeout" : "unreachable";
}

/** Notes a failure in the server log. Only the action and the cause, never the request's data. */
export function logFailure(path: string, error: unknown) {
  const cause = error instanceof Error ? (error.cause as { code?: string } | undefined)?.code : undefined;
  console.error(`[AMS] ${path} failed (${failureOf(error)}): ${error instanceof Error ? error.message : error}${cause ? ` (${cause})` : ""}`);
}

export async function callAms(options: AmsCallOptions): Promise<AmsCallOutcome> {
  // Throws for anything that could change AMS data. Keep this first: see writeProtection.ts.
  await assertAllowed(options.method, options.path);

  const headers = new Headers();
  if (options.contentType) headers.set("Content-Type", options.contentType);
  if (options.cookieJar) headers.set("Cookie", options.cookieJar);
  // The original pages send this on every jQuery call; some MVC actions check it.
  headers.set("X-Requested-With", "XMLHttpRequest");
  if (options.page !== undefined) {
    // What the browser sent from the original page: the page address, and its origin on POSTs.
    headers.set("Referer", `${baseUrl()}/${options.page}`);
    if (options.method === "POST") headers.set("Origin", new URL(baseUrl()).origin);
  }

  const limit = new AbortController();
  const seconds = Math.min(options.timeLimit ?? Infinity, defaultTimeLimit());
  const timer = setTimeout(() => limit.abort(new DOMException("No answer in time", "TimeoutError")), seconds * 1000);
  timer.unref();

  const response = await fetch(`${baseUrl()}/${options.path}${options.search ?? ""}`, {
    method: options.method,
    headers,
    body: options.body,
    redirect: "manual",
    cache: "no-store",
    signal: limit.signal,
  });
  if (options.streamed) clearTimeout(timer);

  // An expired session gets redirected to the login page.
  if (response.status >= 300 && response.status < 400) {
    return { kind: "expired" };
  }

  if (options.expectJson && response.ok) {
    const type = response.headers.get("content-type") ?? "";
    if (type.includes("text/html")) return { kind: "expired" };
  }

  return {
    kind: "ok",
    response,
    cookieJar: mergeCookies(options.cookieJar ?? "", response.headers.getSetCookie()),
  };
}

export type AmsPageOutcome =
  | { kind: "ok"; html: string }
  | { kind: "expired" }
  | { kind: "failed"; failure: AmsFailure };

/**
 * Opens an original page with the user's AMS session and returns its HTML. Only a redirect or the
 * login page means the session has ended; an error from AMS leaves the user signed in.
 */
export async function readAmsPage(options: {
  path: string;
  search?: string;
  page: string;
  cookieJar: string;
}): Promise<AmsPageOutcome> {
  try {
    const page = await callAms({ ...options, method: "GET", expectJson: false, timeLimit: PAGE_TIME_LIMIT });
    if (page.kind === "expired") return page;
    if (!page.response.ok) {
      console.error(`[AMS] ${options.path} answered ${page.response.status}`);
      return { kind: "failed", failure: "error" };
    }
    const html = await page.response.text();
    return html.includes('id="buttonLogin"') ? { kind: "expired" } : { kind: "ok", html };
  } catch (error) {
    if (error instanceof WriteBlockedError) throw error;
    logFailure(options.path, error);
    return { kind: "failed", failure: failureOf(error) };
  }
}

/** Applies Set-Cookie headers to a "name=value; name=value" cookie string. */
export function mergeCookies(jar: string, setCookies: string[]): string {
  const values = new Map<string, string>();
  for (const pair of jar.split(";")) {
    const index = pair.indexOf("=");
    if (index > 0) values.set(pair.slice(0, index).trim(), pair.slice(index + 1).trim());
  }

  for (const header of setCookies) {
    const [pair, ...attributes] = header.split(";");
    const index = pair.indexOf("=");
    if (index <= 0) continue;
    const name = pair.slice(0, index).trim();
    const value = pair.slice(index + 1).trim();

    const attrs = attributes.map((a) => a.trim().toLowerCase());
    const expires = attrs.find((a) => a.startsWith("expires="));
    const expired =
      attrs.includes("max-age=0") || (expires ? Date.parse(expires.slice(8)) < Date.now() : false);

    if (!value || expired) values.delete(name);
    else values.set(name, value);
  }

  return [...values].map(([name, value]) => `${name}=${value}`).join("; ");
}
