import "server-only";
import { assertAllowed } from "./writeProtection";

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

  const response = await fetch(`${baseUrl()}/${options.path}${options.search ?? ""}`, {
    method: options.method,
    headers,
    body: options.body,
    redirect: "manual",
    cache: "no-store",
  });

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
