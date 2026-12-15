"use client";

// Mimics the DataTables setup on the original pages (paging, search and ordering off).
import { useLayoutEffect, type RefObject } from "react";
import { sanitizeHtml } from "@/lib/sanitize-html";

export const DT_TABLE_CLASS = "dataTable no-footer";

export const dtRowClass = (index: number) => (index % 2 === 0 ? "odd" : "even");

/**
 * Inserts the server's summary rows right after <tbody>, like `$('tbody').after(html)`
 * on the original. They sit outside <tbody>, which affects how they're styled.
 */
export function useRowsAfterTbody(tableRef: RefObject<HTMLTableElement | null>, html: string | null) {
  useLayoutEffect(() => {
    const table = tableRef.current;
    const tbody = table?.tBodies[0];
    if (!table || !tbody || !html) return;
    const holder = document.createElement("table");
    holder.innerHTML = `<tbody>${sanitizeHtml(html, "tbody")}</tbody>`;
    const rows = Array.from(holder.tBodies[0]?.childNodes ?? []);
    const anchor = tbody.nextSibling;
    rows.forEach((node) => table.insertBefore(node, anchor));
    return () => {
      rows.forEach((node) => node.parentNode === table && table.removeChild(node));
    };
  }, [tableRef, html]);
}
