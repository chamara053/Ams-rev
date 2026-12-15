"use client";

// The report tables the original builds with
//   $('#tableMain').DataTable({ data, columns, bPaginate: false, searching: false, ordering: false, info: false })
// followed by $('#tableMain tbody').after(html) for the server's total and approval rows.
import { useLayoutEffect, useMemo, useRef } from "react";
import { DT_TABLE_CLASS, dtRowClass, useRowsAfterTbody } from "@/components/legacy/dataTable";
import { sanitizeHtml } from "@/lib/sanitize-html";

export interface ReportHeaderCell {
  text: string;
  rowSpan?: number;
  colSpan?: number;
  className?: string;
}

export interface ReportColumn<Row> {
  data: keyof Row;
  /** The page's createdCell hook. */
  className?: string;
}

export interface ReportTableData<Row> {
  rows: Row[];
  /** Rows the server sends as HTML, placed after <tbody>. */
  sumHtml: string | null;
}

interface Props<Row> {
  /** The table's own classes from the page. */
  className: string;
  /** The page gives the table style="width: 100%". */
  fullWidth?: boolean;
  theadClassName?: string;
  header: ReportHeaderCell[][];
  columns: ReportColumn<Row>[];
  /** null until the first View; a new object each time the page rebuilds the DataTable. */
  data: ReportTableData<Row> | null;
  /** The page's createdRow hook. */
  rowClass?: (row: Row) => string | null | undefined;
}

/** The header cell sized for each column: the one that covers that column alone. */
function columnHeaders(thead: HTMLTableSectionElement): HTMLTableCellElement[] {
  const taken: boolean[][] = Array.from(thead.rows, () => []);
  const headers: HTMLTableCellElement[] = [];
  Array.from(thead.rows).forEach((row, r) => {
    let column = 0;
    for (const cell of Array.from(row.cells)) {
      while (taken[r][column]) column++;
      for (let y = r; y < Math.min(r + cell.rowSpan, taken.length); y++) {
        for (let x = column; x < column + cell.colSpan; x++) taken[y][x] = true;
      }
      if (cell.colSpan === 1) headers[column] = cell;
      column += cell.colSpan;
    }
  });
  return headers;
}

/** The row whose text is longest in this column (_fnGetMaxLenString). */
function widestRow<Row>(rows: Row[], column: keyof Row): number {
  let widest = -1;
  let max = -1;
  rows.forEach((row, i) => {
    const length = String(row[column] ?? "")
      .replace(/<.*?>/g, "")
      .replace(/&nbsp;/g, " ").length;
    if (length > max) {
      max = length;
      widest = i;
    }
  });
  return widest;
}

/**
 * _fnCalculateColumnWidths as it runs once the rows are drawn: the widths come from a hidden
 * copy of the table that holds only the widest cell of each column.
 */
function sizeColumns<Row>(table: HTMLTableElement, rows: Row[], columns: ReportColumn<Row>[], fullWidth: boolean) {
  const copy = table.cloneNode(false) as HTMLTableElement;
  copy.removeAttribute("id");
  copy.style.visibility = "hidden";
  copy.style.width = fullWidth ? "100%" : "";
  const tr = copy.createTBody().insertRow();
  copy.appendChild(table.tHead!.cloneNode(true));
  const measured = columnHeaders(copy.tHead!);
  measured.forEach((th) => (th.style.width = ""));
  if (rows.length > 0) {
    columns.forEach((column, c) => {
      tr.appendChild(table.tBodies[0].rows[widestRow(rows, column.data)].cells[c].cloneNode(true));
    });
  }
  const holder = document.createElement("div");
  holder.appendChild(copy);
  table.parentElement!.appendChild(holder);

  let total = 0;
  const widths = measured.map((th) => {
    const style = getComputedStyle(th);
    const edges =
      parseFloat(style.paddingLeft) +
      parseFloat(style.paddingRight) +
      parseFloat(style.borderLeftWidth) +
      parseFloat(style.borderRightWidth);
    const width = Math.ceil(th.getBoundingClientRect().width);
    total += width;
    return Math.max(0, width - edges);
  });
  holder.remove();

  columnHeaders(table.tHead!).forEach((th, c) => (th.style.width = `${widths[c]}px`));
  table.style.width = fullWidth ? "100%" : `${total}px`;
}

const RESIZE_THROTTLE_MS = 200;

export default function ReportTable<Row>({
  className,
  fullWidth = false,
  theadClassName,
  header,
  columns,
  data,
  rowClass,
}: Props<Row>) {
  const tableRef = useRef<HTMLTableElement>(null);
  const rows = data?.rows ?? null;
  const initialised = rows !== null;

  const cells = useMemo(
    () => (rows ?? []).map((row) => columns.map((c) => ({ __html: sanitizeHtml(String(row[c.data] ?? "")) }))),
    [rows, columns],
  );

  useLayoutEffect(() => {
    const table = tableRef.current;
    if (!table || !rows) return;
    sizeColumns(table, rows, columns, fullWidth);
    // DataTables follows the window only when the table's width is a percentage.
    if (!fullWidth) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      timer ??= setTimeout(() => {
        timer = undefined;
        sizeColumns(table, rows, columns, fullWidth);
      }, RESIZE_THROTTLE_MS);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      clearTimeout(timer);
    };
  }, [rows, columns, fullWidth]);

  useRowsAfterTbody(tableRef, data?.sumHtml ?? null);

  // The wrapper is there from the start so the table keeps its element when it is first filled.
  return (
    <div
      id={initialised ? "tableMain_wrapper" : undefined}
      className={initialised ? "dataTables_wrapper no-footer" : undefined}
    >
      <table
        ref={tableRef}
        id="tableMain"
        className={initialised ? `${className} ${DT_TABLE_CLASS}` : className}
        style={fullWidth ? { width: "100%" } : undefined}
        role={initialised ? "grid" : undefined}
      >
        <thead className={theadClassName}>
          {header.map((row, r) => (
            <tr key={r} role={initialised ? "row" : undefined}>
              {row.map((cell, c) => (
                <th
                  key={c}
                  className={[
                    "text-center",
                    cell.className,
                    initialised && (cell.colSpan ?? 1) === 1 && "sorting_disabled",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  rowSpan={cell.rowSpan ?? (initialised ? 1 : undefined)}
                  colSpan={cell.colSpan ?? (initialised ? 1 : undefined)}
                >
                  {cell.text}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {rows?.length === 0 && (
            <tr className="odd">
              <td valign="top" colSpan={columns.length} className="dataTables_empty">
                No data available in table
              </td>
            </tr>
          )}
          {rows?.map((row, i) => (
            <tr key={i} role="row" className={[rowClass?.(row), dtRowClass(i)].filter(Boolean).join(" ")}>
              {columns.map((column, c) => (
                <td key={c} className={column.className} dangerouslySetInnerHTML={cells[i][c]} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
