import "server-only";
import { callAms } from "@/services/ams/server";
import { getAmsCookieJar } from "@/lib/session";

// Some original pages are rendered by AMS with values only its server knows, written into
// hidden inputs (for example the requester and the period of a request opened from Pending
// Tasks). We read the same page with the user's AMS session and take those values from it, so
// our page starts from exactly what AMS would have given the original.

export type PageFieldsOutcome = { kind: "ok"; fields: Record<string, string> } | { kind: "expired" };

const decode = (text: string) =>
  text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/&amp;/g, "&");

const attribute = (tag: string, name: string) =>
  new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i").exec(tag);

/** The value attribute of each <input> with one of the given ids ("" when it has none). */
export function parseInputValues(html: string, ids: readonly string[]): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const [tag] of html.matchAll(/<input\b[^>]*>/gi)) {
    const idMatch = attribute(tag, "id");
    const id = idMatch ? (idMatch[1] ?? idMatch[2]) : null;
    if (!id || !ids.includes(id) || id in fields) continue;
    const value = attribute(tag, "value");
    fields[id] = value ? decode(value[1] ?? value[2]) : "";
  }
  return fields;
}

/**
 * Reads an original page ("Attendance/employeetimecardview") with the given query string and
 * returns the values of the listed inputs.
 */
export async function loadPageFields(
  path: string,
  query: Record<string, string | string[] | undefined>,
  ids: readonly string[],
): Promise<PageFieldsOutcome> {
  const jar = await getAmsCookieJar();
  if (!jar) return { kind: "expired" };
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const v of Array.isArray(value) ? value : value === undefined ? [] : [value]) search.append(key, v);
  }
  const text = search.toString();
  const page = await callAms({
    method: "GET",
    path,
    search: text ? `?${text}` : "",
    page: "Process/pendingtask",
    cookieJar: jar,
    expectJson: false,
  });
  if (page.kind !== "ok") return { kind: "expired" };
  // AMS answers an unknown request with its error page: the fields stay empty, as nothing was found.
  if (!page.response.ok) return { kind: "ok", fields: {} };
  const html = await page.response.text();
  if (html.includes('id="buttonLogin"')) return { kind: "expired" };
  return { kind: "ok", fields: parseInputValues(html, ids) };
}
