// Cleans the HTML some AMS actions return before we insert it into the page.
//
// The fragments are inserted as-is by the original (jQuery .html()), and none of the ones
// inspected contain scripts or inline handlers. Removing only what can run code keeps every
// class, id, data-* attribute, input and image the legacy styles and page logic rely on,
// while still protecting against script typed into free-text fields such as reasons or remarks.

const BLOCKED_TAGS = "script, iframe, frame, frameset, object, embed, base, meta, link";
const URL_ATTRIBUTES = ["href", "src", "action", "formaction", "xlink:href", "poster"];

/** Where the fragment will go, so the parser keeps table pieces such as bare <td> or <tr>. */
export type HtmlContext = "block" | "tbody" | "row";

function parseInto(doc: Document, html: string, context: HtmlContext): Element {
  if (context === "row") {
    const table = doc.createElement("table");
    table.innerHTML = `<tbody><tr>${html}</tr></tbody>`;
    return table.querySelector("tr") as Element;
  }
  if (context === "tbody") {
    const table = doc.createElement("table");
    table.innerHTML = `<tbody>${html}</tbody>`;
    return table.tBodies[0];
  }
  const holder = doc.createElement("div");
  holder.innerHTML = html;
  return holder;
}

export function sanitizeHtml(html: string, context: HtmlContext = "block"): string {
  if (!html) return "";
  // An inert document: nothing in it loads or runs while we clean it.
  const doc = document.implementation.createHTMLDocument("");
  const root = parseInto(doc, html, context);

  root.querySelectorAll(BLOCKED_TAGS).forEach((el) => el.remove());

  root.querySelectorAll("*").forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith("on")) {
        el.removeAttribute(attr.name);
      } else if (URL_ATTRIBUTES.includes(name) && /^\s*(javascript|vbscript):/i.test(attr.value)) {
        el.removeAttribute(attr.name);
      } else if (name === "href" && /^\s*data:/i.test(attr.value) && !/^\s*data:image\//i.test(attr.value)) {
        // base64 photos stay; a data: link to anything else could open a page of its own.
        el.removeAttribute(attr.name);
      }
    }
  });

  // Photos are written relative to the original page ("../Data/ProfileImages/x.png"), which
  // would point into our app. Send them through the gateway's image route instead.
  root.querySelectorAll("img[src]").forEach((img) => {
    const match = /^\s*(?:\.\.\/|\/AMSCEB\/)?(Data\/.+)$/i.exec(img.getAttribute("src") ?? "");
    if (match) img.setAttribute("src", `/api/ams-data/${match[1]}`);
  });

  return root.innerHTML;
}
