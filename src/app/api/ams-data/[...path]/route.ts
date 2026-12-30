import type { NextRequest } from "next/server";
import { callAms } from "@/services/ams/server";
import { getAmsCookieJar } from "@/lib/session";

// Images the AMS server keeps under /AMSCEB/Data (profile photos). Server-built HTML refers to
// them as "../Data/...", which ServerHtml rewrites to this route so the AMS address stays here.
const ALLOWED = /^Data\/ProfileImages\/[^/]+\.(png|jpe?g|gif|bmp)$/i;

export async function GET(_request: NextRequest, context: RouteContext<"/api/ams-data/[...path]">) {
  const { path } = await context.params;
  const relative = path.map(decodeURIComponent).join("/");
  if (!ALLOWED.test(relative) || relative.includes("..")) return new Response(null, { status: 404 });

  try {
    const outcome = await callAms({
      method: "GET",
      path: path.map(encodeURIComponent).join("/"),
      cookieJar: await getAmsCookieJar(),
      expectJson: false,
      streamed: true,
    });
    if (outcome.kind === "expired" || !outcome.response.ok) {
      return new Response(null, { status: outcome.kind === "expired" ? 404 : outcome.response.status });
    }
    const type = outcome.response.headers.get("content-type") ?? "";
    if (!type.startsWith("image/")) return new Response(null, { status: 404 });
    return new Response(outcome.response.body, {
      headers: { "content-type": type, "cache-control": "private, max-age=3600" },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
