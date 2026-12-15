import type { SelectOption } from "@/components/legacy/BootstrapSelect";

/** The <option>s AMS sends as HTML (for example from LoadUpdateStatus). Browser only. */
export function parseOptions(html: string): SelectOption[] {
  const doc = new DOMParser().parseFromString(`<select>${html}</select>`, "text/html");
  return Array.from(doc.querySelectorAll("option")).map((o) => ({ value: o.value, text: o.text }));
}
