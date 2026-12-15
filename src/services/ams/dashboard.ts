import "server-only";
import { callAms } from "@/services/ams/server";
import { getAmsCookieJar } from "@/lib/session";

// The original dashboard (Main/categoryselect) is built on the server from the signed-in user's
// privileges: each card shows only the tiles that user may open. We read that page with the
// user's AMS session so the same tiles appear, in the same order, decided by AMS itself.

export interface DashboardTile {
  /** Original page address, e.g. "/AMSCEB/Process/pendingtask". */
  href: string;
  /** Font Awesome classes, e.g. "fas fa-edit fa-2x text-center". */
  iconClass: string;
  label: string;
}

export interface DashboardCard {
  heading: string;
  tiles: DashboardTile[];
}

export type DashboardOutcome = { kind: "ok"; cards: DashboardCard[] } | { kind: "expired" };

const decode = (text: string) =>
  text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();

export function parseDashboard(html: string): DashboardCard[] {
  const sections = html.split(/<div class="col-md-10 offset-md-1 card-sec-category">/).slice(1);
  return sections.map((section) => {
    const heading = decode(/<h5 class="mar-bottom-4">([\s\S]*?)<\/h5>/.exec(section)?.[1] ?? "");
    const tiles: DashboardTile[] = [];
    const tilePattern =
      /<div class="col-md-2 pad-dash-main">\s*<a href="([^"]*)">[\s\S]*?<i class="([^"]*)"><\/i>[\s\S]*?<p class="dash-heading">([\s\S]*?)<\/p>/g;
    for (const m of section.matchAll(tilePattern)) {
      tiles.push({ href: decode(m[1]), iconClass: m[2], label: decode(m[3]) });
    }
    return { heading, tiles };
  });
}

export async function loadDashboard(): Promise<DashboardOutcome> {
  const jar = await getAmsCookieJar();
  if (!jar) return { kind: "expired" };
  // The browser opens this page straight after signing in, from the login page.
  const page = await callAms({ method: "GET", path: "Main/categoryselect", page: "", cookieJar: jar, expectJson: false });
  if (page.kind !== "ok" || !page.response.ok) return { kind: "expired" };
  const html = await page.response.text();
  if (html.includes('id="buttonLogin"')) return { kind: "expired" };
  return { kind: "ok", cards: parseDashboard(html) };
}
