// The Copy, CSV, Excel, PDF and Print actions of the original list pages.
//
// The original uses DataTables Buttons 1.6.4 with JSZip and pdfmake, configured the same way on
// every page: { copy, title }, csv, { excel, title }, { pdf, title }, { print, title }. This is a
// port of those five actions with the same defaults, so the files and print view come out the
// same: same file names, separators, newlines, Excel cell types and widths, PDF styles and
// print layout.
import type { Content, TDocumentDefinitions } from "pdfmake/interfaces";
import { EXCEL_TEMPLATES } from "./excelTemplates";

export interface ExportData {
  header: string[];
  body: string[][];
}

// ---------------------------------------------------------------------------------------------
// Reading the table, as buttons.exportData() does (stripHtml, trim, stripNewlines, decodeEntities)

let entityDecoder: HTMLTextAreaElement | null = null;

export function cleanCell(html: string, decodeEntities: boolean): string {
  let text = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "");
  text = text.replace(/<!--.*?-->/g, "");
  text = text.replace(/<([^>'"]*('[^']*'|"[^"]*")?)*>/g, "");
  text = text.replace(/^\s+|\s+$/g, "");
  text = text.replace(/\n/g, " ");
  if (decodeEntities) {
    entityDecoder ??= document.createElement("textarea");
    entityDecoder.innerHTML = text;
    text = entityDecoder.value;
  }
  return text;
}

/** The header and body of a rendered table, the way the original export reads them. */
export function readTable(table: HTMLTableElement, { decodeEntities = true } = {}): ExportData {
  const headRow = table.tHead?.rows[table.tHead.rows.length - 1];
  const header = Array.from(headRow?.cells ?? []).map((cell) => cleanCell(cell.innerHTML, decodeEntities));
  const body: string[][] = [];
  for (const tbody of Array.from(table.tBodies)) {
    for (const row of Array.from(tbody.rows)) {
      // DataTables' "No data available in table" row is not data.
      if (row.querySelector("td.dataTables_empty")) continue;
      body.push(Array.from(row.cells).map((cell) => cleanCell(cell.innerHTML, decodeEntities)));
    }
  }
  return { header, body };
}

// ---------------------------------------------------------------------------------------------
// Shared helpers

/** buttons.exportInfo(): the file name is the title, or the page title when there is none. */
function exportFilename(title: string | null, extension: string): string {
  const base = title ?? document.title;
  return base.trim().replace(/[^a-zA-Z0-9_¡-￿.,\-_ !()]/g, "") + extension;
}

function newline(): string {
  return /Windows/.test(navigator.userAgent) ? "\r\n" : "\n";
}

function joinFields(data: ExportData, separator: string, boundary: string, escapeChar: string): { text: string; rows: number } {
  const nl = newline();
  const boundaryPattern = boundary ? new RegExp(boundary, "g") : null;
  const line = (fields: string[]) =>
    fields
      .map((field) =>
        boundary && boundaryPattern ? boundary + String(field).replace(boundaryPattern, escapeChar + boundary) + boundary : field,
      )
      .join(separator);
  const head = line(data.header) + nl;
  const rows = data.body.map(line);
  return { text: head + rows.join(nl), rows: rows.length };
}

function saveFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.dispatchEvent(new MouseEvent("click"));
  setTimeout(() => URL.revokeObjectURL(url), 40_000);
}

// The "Copy to clipboard" box, buttons.info(): fades in, and out after `timeout` ms.
let infoTimer: ReturnType<typeof setTimeout> | null = null;
const FADE_MS = 400;

function fade(el: HTMLElement, show: boolean, done?: () => void) {
  el.style.transition = `opacity ${FADE_MS}ms`;
  if (show) {
    el.style.display = "block";
    el.style.opacity = "0";
    requestAnimationFrame(() => (el.style.opacity = "1"));
  } else {
    el.style.opacity = "0";
  }
  setTimeout(() => {
    if (!show) el.style.display = "none";
    done?.();
  }, FADE_MS);
}

function hideInfo() {
  if (infoTimer) clearTimeout(infoTimer);
  infoTimer = null;
  const box = document.getElementById("datatables_buttons_info");
  if (box) fade(box, false, () => box.remove());
}

function showInfo(title: string, message: string | HTMLElement, timeout: number): HTMLElement {
  if (infoTimer) clearTimeout(infoTimer);
  document.getElementById("datatables_buttons_info")?.remove();
  const box = document.createElement("div");
  box.id = "datatables_buttons_info";
  box.className = "dt-button-info";
  box.innerHTML = title ? `<h2>${title}</h2>` : "";
  const body = document.createElement("div");
  if (typeof message === "string") body.innerHTML = message;
  else body.append(message);
  box.append(body);
  box.style.display = "none";
  // The original appends to <body>, where Bootstrap's base styles apply. Ours are scoped to the
  // .ams-legacy root, so the box goes there (it is position: fixed, so it sits in the same place).
  (document.querySelector(".ams-legacy") ?? document.body).append(box);
  fade(box, true);
  if (timeout) infoTimer = setTimeout(hideInfo, timeout);
  return box;
}

// ---------------------------------------------------------------------------------------------
// Copy

export function copyTable(data: ExportData, title: string | null, container: HTMLElement): Promise<void> {
  const nl = newline();
  const { text, rows } = joinFields(data, "\t", "", "\\");
  const value = title ? title + nl + nl + text : text;

  const holder = document.createElement("div");
  Object.assign(holder.style, { height: "1px", width: "1px", overflow: "hidden", position: "fixed", top: "0", left: "0" });
  const textarea = document.createElement("textarea");
  textarea.readOnly = true;
  textarea.value = value;
  holder.append(textarea);

  if (document.queryCommandSupported?.("copy")) {
    container.append(holder);
    textarea.focus();
    textarea.select();
    try {
      // execCommand, like the original: it keeps the copy synchronous with the click.
      const copied = document.execCommand("copy");
      holder.remove();
      if (copied) {
        const message = rows === 1 ? "Copied one row to clipboard" : `Copied ${rows} rows to clipboard`;
        showInfo("Copy to clipboard", message, 2000);
        return Promise.resolve();
      }
    } catch {
      // Falls through to the manual copy prompt below.
    }
  }

  // Copy blocked: show the text selected and ask for Ctrl+C, as the original does.
  return new Promise((resolve) => {
    const prompt = document.createElement("span");
    prompt.innerHTML =
      "Press <i>ctrl</i> or <i>⌘</i> + <i>C</i> to copy the table data<br>to your system clipboard.<br><br>To cancel, click this message or press escape.";
    prompt.append(holder);
    const box = showInfo("Copy to clipboard", prompt, 0);
    textarea.focus();
    textarea.select();
    const close = () => {
      box.removeEventListener("click", close);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("copy", close);
      document.removeEventListener("cut", close);
      hideInfo();
      resolve();
    };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close();
    box.addEventListener("click", close);
    document.addEventListener("keydown", onKey);
    document.addEventListener("copy", close);
    document.addEventListener("cut", close);
  });
}

// ---------------------------------------------------------------------------------------------
// CSV (the original button has no title, so the file is named after the page title)

export function downloadCsv(data: ExportData) {
  const { text } = joinFields(data, ",", '"', '"');
  const charset = document.characterSet ? `;charset=${document.characterSet}` : "";
  saveFile(new Blob([text], { type: `text/csv${charset}` }), exportFilename(null, ".csv"));
}

// ---------------------------------------------------------------------------------------------
// Excel

const EXCEL_FORMATS: { match: RegExp; style: number; fmt?: (value: string) => number }[] = [
  { match: /^-?\d+\.\d%$/, style: 60, fmt: (a) => Number(a) / 100 },
  { match: /^-?\d+\.?\d*%$/, style: 56, fmt: (a) => Number(a) / 100 },
  { match: /^-?\$[\d,]+.?\d*$/, style: 57 },
  { match: /^-?£[\d,]+.?\d*$/, style: 58 },
  { match: /^-?€[\d,]+.?\d*$/, style: 59 },
  { match: /^-?\d+$/, style: 65 },
  { match: /^-?\d+\.\d{2}$/, style: 66 },
  { match: /^\([\d,]+\)$/, style: 61, fmt: (a) => -1 * Number(a.replace(/[()]/g, "")) },
  { match: /^\([\d,]+\.\d{2}\)$/, style: 62, fmt: (a) => -1 * Number(a.replace(/[()]/g, "")) },
  { match: /^-?[\d,]+$/, style: 63 },
  { match: /^-?[\d,]+\.\d{2}$/, style: 64 },
  { match: /^[\d]{4}-[\d]{2}-[\d]{2}$/, style: 67, fmt: (a) => Math.round(25569 + Date.parse(a) / 864e5) },
];

function columnLetter(index: number): string {
  let letters = "";
  for (let n = index; n >= 0; n = Math.floor(n / 26) - 1) letters = String.fromCharCode((n % 26) + 65) + letters;
  return letters;
}

function columnWidth(data: ExportData, column: number): number {
  let width = data.header[column].length;
  for (const row of data.body) {
    const value = row[column] ?? "";
    const length = value.includes("\n") ? Math.max(...value.split("\n").map((part) => part.length)) : value.length;
    if (length > width) width = length;
    if (width > 40) return 54;
  }
  width *= 1.35;
  return width > 6 ? width : 6;
}

interface NodeSpec {
  attr?: Record<string, string | number>;
  children?: Node[];
  text?: string | number;
}

function xmlNode(doc: XMLDocument, name: string, spec: NodeSpec = {}): Element {
  const el = doc.createElement(name);
  for (const [key, value] of Object.entries(spec.attr ?? {})) el.setAttribute(key, String(value));
  for (const child of spec.children ?? []) el.appendChild(child);
  if (spec.text !== undefined && spec.text !== null) el.appendChild(doc.createTextNode(String(spec.text)));
  return el;
}

// Some browsers drop the xmlns:r declaration when serialising; the original works around it.
let dropsNamespaces: boolean | undefined;

function serialiseXml(doc: XMLDocument): string {
  const serializer = new XMLSerializer();
  dropsNamespaces ??= !serializer
    .serializeToString(new DOMParser().parseFromString(EXCEL_TEMPLATES["xl/worksheets/sheet1.xml"], "text/xml"))
    .includes("xmlns:r");
  if (dropsNamespaces) {
    const root = doc.childNodes[0] as Element;
    const moved: { name: string; value: string }[] = [];
    for (let i = root.attributes.length - 1; i >= 0; i--) {
      const { nodeName, nodeValue } = root.attributes[i];
      if (nodeName.includes(":")) {
        moved.push({ name: nodeName, value: nodeValue ?? "" });
        root.removeAttribute(nodeName);
      }
    }
    for (const { name, value } of moved) {
      const attr = doc.createAttribute(name.replace(":", "_dt_b_namespace_token_"));
      attr.value = value;
      root.setAttributeNode(attr);
    }
  }
  let xml = serializer.serializeToString(doc);
  if (dropsNamespaces) {
    if (!xml.includes("<?xml")) xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + xml;
    xml = xml.replace(/_dt_b_namespace_token_/g, ":").replace(/xmlns:NS[\d]+="" NS[\d]+:/g, "");
  }
  return xml.replace(/<([^<>]*?) xmlns=""([^<>]*?)>/g, "<$1 $2>");
}

export async function downloadExcel(data: ExportData, title: string | null) {
  const { default: JSZip } = await import("jszip");
  const parse = (name: string) => new DOMParser().parseFromString(EXCEL_TEMPLATES[name], "text/xml");
  const sheet = parse("xl/worksheets/sheet1.xml");
  const workbook = parse("xl/workbook.xml");
  const sheetData = sheet.getElementsByTagName("sheetData")[0];
  const files: Record<string, XMLDocument> = {
    "_rels/.rels": parse("_rels/.rels"),
    "xl/_rels/workbook.xml.rels": parse("xl/_rels/workbook.xml.rels"),
    "xl/workbook.xml": workbook,
    "xl/styles.xml": parse("xl/styles.xml"),
    "xl/worksheets/sheet1.xml": sheet,
    "[Content_Types].xml": parse("[Content_Types].xml"),
  };

  let rowCount = 0;
  const addRow = (cells: (string | number | null | undefined)[]) => {
    const rowNumber = rowCount + 1;
    const row = xmlNode(sheet, "row", { attr: { r: rowNumber } });
    cells.forEach((raw, i) => {
      if (raw === null || raw === undefined || raw === "") return;
      const ref = columnLetter(i) + rowNumber;
      const original = raw;
      const value = typeof raw === "string" ? raw.trim() : raw;
      let cell: Element | null = null;

      if (typeof value === "string" && !/^0\d+/.test(value)) {
        const format = EXCEL_FORMATS.find((f) => f.match.test(value));
        if (format) {
          const digits = value.replace(/[^\d.-]/g, "");
          const formatted = format.fmt ? format.fmt(digits) : digits;
          cell = xmlNode(sheet, "c", { attr: { r: ref, s: format.style }, children: [xmlNode(sheet, "v", { text: formatted })] });
        }
      }
      if (!cell) {
        const isNumber = typeof value === "number" || (/^-?\d+(\.\d+)?$/.test(value) && !/^0\d+/.test(value));
        if (isNumber) {
          cell = xmlNode(sheet, "c", { attr: { t: "n", r: ref }, children: [xmlNode(sheet, "v", { text: value })] });
        } else {
          const text = String(original).replace(/[\x00-\x09\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, "");
          cell = xmlNode(sheet, "c", {
            attr: { t: "inlineStr", r: ref },
            children: [xmlNode(sheet, "is", { children: [xmlNode(sheet, "t", { text, attr: { "xml:space": "preserve" } })] })],
          });
        }
      }
      row.appendChild(cell);
    });
    sheetData.appendChild(row);
    rowCount++;
  };

  const mergeAcross = (rowNumber: number, lastColumn: number) => {
    const merges = sheet.getElementsByTagName("mergeCells")[0];
    merges.appendChild(xmlNode(sheet, "mergeCell", { attr: { ref: `A${rowNumber}:${columnLetter(lastColumn)}${rowNumber}` } }));
    merges.setAttribute("count", String(Number(merges.getAttribute("count")) + 1));
    const row = sheet.getElementsByTagName("row")[rowNumber - 1];
    Array.from(row.getElementsByTagName("c")).forEach((c) => c.setAttribute("s", "51"));
  };

  if (title) {
    addRow([title]);
    mergeAcross(rowCount, data.header.length - 1);
  }
  addRow(data.header);
  const rows = sheet.getElementsByTagName("row");
  Array.from(rows[rows.length - 1].getElementsByTagName("c")).forEach((c) => c.setAttribute("s", "2"));
  data.body.forEach(addRow);

  const cols = xmlNode(sheet, "cols");
  const worksheet = sheet.getElementsByTagName("worksheet")[0];
  worksheet.insertBefore(cols, worksheet.firstChild);
  data.header.forEach((_, i) =>
    cols.appendChild(xmlNode(sheet, "col", { attr: { min: i + 1, max: i + 1, width: columnWidth(data, i), customWidth: 1 } })),
  );
  Array.from(workbook.querySelectorAll("sheets sheet")).forEach((s) => s.setAttribute("name", "Sheet1"));

  const merges = sheet.getElementsByTagName("mergeCells")[0];
  if (merges && merges.children.length === 0) merges.remove();

  const zip = new JSZip();
  for (const [path, doc] of Object.entries(files)) zip.file(path, serialiseXml(doc));
  const blob = await zip.generateAsync({
    type: "blob",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  saveFile(blob, exportFilename(title, ".xlsx"));
}

// ---------------------------------------------------------------------------------------------
// PDF

/** The pdfmake document the original PDF button builds. */
export function pdfDocument(data: ExportData, title: string | null): TDocumentDefinitions {
  const body = [
    data.header.map((text) => ({ text, style: "tableHeader" })),
    ...data.body.map((row, i) => row.map((text) => ({ text: text ?? "", style: i % 2 ? "tableBodyEven" : "tableBodyOdd" }))),
  ];
  const content: Content[] = [{ table: { headerRows: 1, body }, layout: "noBorders" }];
  if (title) content.unshift({ text: title, style: "title", margin: [0, 0, 0, 12] });
  return {
    pageSize: "A4",
    pageOrientation: "portrait",
    content,
    styles: {
      tableHeader: { bold: true, fontSize: 11, color: "white", fillColor: "#2d4154", alignment: "center" },
      tableBodyEven: {},
      tableBodyOdd: { fillColor: "#f3f3f3" },
      tableFooter: { bold: true, fontSize: 11, color: "white", fillColor: "#2d4154" },
      title: { alignment: "center", fontSize: 15 },
      message: {},
    },
    defaultStyle: { fontSize: 10 },
  };
}

export async function downloadPdf(data: ExportData, title: string | null) {
  const pdfMake = await import("pdfmake/build/pdfmake");
  const { default: vfs } = await import("pdfmake/build/vfs_fonts");
  pdfMake.addVirtualFileSystem(vfs);
  await pdfMake.createPdf(pdfDocument(data, title)).download(exportFilename(title, ".pdf"));
}

// ---------------------------------------------------------------------------------------------
// Print: a new window with the page's styles, the title and a plain copy of the table.

function absoluteUrl(url: string): string {
  return new URL(url, document.baseURI).href;
}

/** `data` is read with decodeEntities off, as the original print does, so the browser renders them. */
export function printTable(tableClassName: string, data: ExportData, title: string | null) {
  const heading = title ?? (document.title || "Exported data");
  const row = (cells: string[], tag: "th" | "td") => `<tr>${cells.map((c) => `<${tag} >${c ?? ""}</${tag}>`).join("")}</tr>`;
  const html =
    `<table class="${tableClassName}">` +
    `<thead>${row(data.header, "th")}</thead>` +
    `<tbody>${data.body.map((r) => row(r, "td")).join("")}</tbody>` +
    "</table>";

  const win = window.open("", "");
  if (!win) return;
  win.document.close();
  let head = `<title>${heading}</title>`;
  document.querySelectorAll("style, link").forEach((node) => {
    const clone = node.cloneNode(true) as HTMLElement;
    if (clone instanceof HTMLLinkElement) clone.href = absoluteUrl(clone.getAttribute("href") ?? "");
    head += clone.outerHTML;
  });
  win.document.head.innerHTML = head;
  win.document.body.innerHTML = `<h1>${heading}</h1><div></div>${html}<div></div>`;
  // ams-legacy only so our scoped copy of the original styles applies, as the global ones did.
  win.document.body.classList.add("dt-print-view", "ams-legacy");
  win.document.body.querySelectorAll("img").forEach((img) => img.setAttribute("src", absoluteUrl(img.getAttribute("src") ?? "")));
  win.setTimeout(() => {
    win.print();
    win.close();
  }, 1000);
}
