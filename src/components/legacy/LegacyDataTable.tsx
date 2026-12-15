"use client";

// The DataTables 1.10.20 list the original pages build with
//   $('#table').DataTable({ data, columns, dom: 'Bfrtip', buttons: [...] })
// with every other option at its default: ordered by the first column, smart search over all
// columns, 10 rows a page with "simple_numbers" paging, and column widths fixed once from the
// widest content. Pages that use the default dom ("lfrtip", a page length menu instead of the
// buttons), another initial order, or rows added to an empty table set the matching props.
// Markup, classes and text follow what DataTables renders, so the original stylesheet applies
// unchanged.
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import DataTableButtons from "./DataTableButtons";
import { cleanCell, type ExportData } from "./tableExport";
import { sanitizeHtml } from "@/lib/sanitize-html";

export interface LegacyColumn<Row> {
  /** Header text, as written in the page's <th>. */
  title: string;
  /** The <th> holds markup (such as a checkbox) rather than text. */
  titleHtml?: boolean;
  /** Class on the <th>, e.g. "d-none" for the id columns the original hides. */
  thClassName?: string;
  /** The cell's data. DataTables inserts it as HTML. */
  data: (row: Row) => string;
  /** The page's createdCell hook: a class added to the cell when it is created. */
  cellClass?: (cellData: string, row: Row) => string | undefined;
  /** The cell's align attribute, for rows the page adds as <tr> markup. */
  cellAlign?: (row: Row) => "left" | "center" | "right" | undefined;
  /** A columnDefs render for type "sort": the value the column orders by. */
  sortData?: (cellData: string) => string;
  /** The header cell's scope attribute, where the page writes one. */
  scope?: string;
  /**
   * A render function whose output holds live inputs (time pickers, checkboxes): the cell shows
   * this instead of the data, which still serves searching and exporting.
   */
  render?: (row: Row) => ReactNode;
}

interface Props<Row> {
  id: string;
  /** The table's own classes from the page, e.g. "table table-codensed". */
  className: string;
  columns: LegacyColumn<Row>[];
  /** null until the page first creates the DataTable; the bare table shows until then. */
  rows: Row[] | null;
  /**
   * Changes each time the page destroys and recreates the DataTable (each View click): search,
   * order, paging and column widths start again. A change of rows alone is a redraw.
   */
  initKey: number;
  /** The page's reportName, for the export buttons. */
  reportName?: string;
  /** "Bfrtip" (export buttons, the default here) or DataTables' own default "lfrtip". */
  dom?: "Bfrtip" | "lfrtip";
  /** The order option; DataTables' default is the first column ascending. */
  initialOrder?: Order;
  /**
   * "data": the rows are the data option. "added": the DataTable is created on the table as it
   * stands (no rows, or those destroy() put back) and the rows are added afterwards with
   * row.add(), so the widths come from what was there at creation and are not adjusted again.
   * "added" assumes a header cell is hidden, which sends DataTables down its slow width path.
   */
  source?: "data" | "added";
  /**
   * Filled with the row indexes in the table's current order (searching ignored), the order
   * rows().every() walks them in.
   */
  currentOrderRef?: RefObject<number[]>;
  /** The pageLength option; DataTables' default is 10. */
  pageLength?: number;
  /** ordering: false leaves the rows in data order and the headers unsortable. */
  ordering?: boolean;
  /** paging: false shows every row, without the length menu and the page buttons. */
  paging?: boolean;
  /** info: false leaves out the "Showing 1 to 10" line. */
  info?: boolean;
  /** autoWidth: false skips the column width calculation: no widths are written. */
  autoWidth?: boolean;
  /**
   * Header cells the page writes after the last column, with no column of their own (the
   * columns option is shorter than the header). DataTables leaves them unsortable and unsized.
   */
  extraHeaders?: string[];
  /** The page's createdRow hook: a class added to the row when it is created. */
  rowClass?: (row: Row) => string | undefined;
  onCellClick?: (
    row: Row,
    cell: HTMLTableCellElement,
    event: MouseEvent<HTMLTableCellElement>,
  ) => void;
}

const LENGTH_MENU = [10, 25, 50, 100];
const NO_EXTRA_HEADERS: string[] = [];
const NUMBERS_LENGTH = 7;

// ---------------------------------------------------------------------------------------------
// Types and ordering (DataTable.ext.type.detect / .order)

type ColumnType =
  "num" | "date" | "num-fmt" | "html-num" | "html-num-fmt" | "html" | "string";

const RE_DATE =
  /^\d{2,4}[./-]\d{1,2}[./-]\d{1,2}([T ]{1}\d{1,2}[:.]\d{2}([.:]\d{2})?)?$/;
const RE_FORMATTED_NUMERIC = /[',$£€¥%  ₽₩₺rfkɃΞ]/gi;
const RE_HTML = /<.*?>/g;
const RE_NEW_LINES = /[\r\n\u2028]/g;

const isEmpty = (d: string) => !d || d === "-";
const stripHtml = (d: string) => d.replace(RE_HTML, "");

function isNumber(d: string, formatted = false): boolean {
  if (isEmpty(d)) return true;
  const value = formatted ? d.replace(RE_FORMATTED_NUMERIC, "") : d;
  return !isNaN(parseFloat(value)) && isFinite(Number(value));
}

const htmlNumeric = (d: string, formatted = false) =>
  isEmpty(d) || isNumber(stripHtml(d), formatted);

const DETECTORS: [ColumnType, (d: string) => boolean][] = [
  ["num", (d) => isNumber(d)],
  [
    "date",
    (d) => (!d || RE_DATE.test(d)) && (!isNaN(Date.parse(d)) || isEmpty(d)),
  ],
  ["num-fmt", (d) => isNumber(d, true)],
  ["html-num", (d) => htmlNumeric(d)],
  ["html-num-fmt", (d) => htmlNumeric(d, true)],
  ["html", (d) => isEmpty(d) || (d.includes("<") && d.includes(">"))],
];

function detectType(values: string[]): ColumnType {
  for (let j = 0; j < DETECTORS.length; j++) {
    const [type, test] = DETECTORS[j];
    const last = j === DETECTORS.length - 1;
    let matched = false;
    for (const value of values) {
      matched = test(value);
      if (!matched && !last) break;
      if (matched && type === "html") break;
    }
    if (matched) return type;
  }
  return "string";
}

function numericPre(d: string, ...strip: RegExp[]): number {
  if (!d || d === "-") return -Infinity;
  let value = d;
  for (const re of strip) value = value.replace(re, "");
  return Number(value);
}

const ORDER_PRE: Record<ColumnType, (d: string) => number | string> = {
  num: (d) => numericPre(d),
  "num-fmt": (d) => numericPre(d, RE_FORMATTED_NUMERIC),
  "html-num": (d) => numericPre(d, RE_HTML),
  "html-num-fmt": (d) => numericPre(d, RE_HTML, RE_FORMATTED_NUMERIC),
  date: (d) => {
    const ts = Date.parse(d);
    return isNaN(ts) ? -Infinity : ts;
  },
  html: (d) => (isEmpty(d) ? "" : stripHtml(d).toLowerCase()),
  string: (d) => (isEmpty(d) ? "" : d.toLowerCase()),
};

// ---------------------------------------------------------------------------------------------
// Searching (_fnFilterData, _fnFilterCreateSearch with smart search)

let filterDiv: HTMLDivElement | null = null;

function filterText(data: string, type: ColumnType): string {
  let value = data;
  if (type === "html")
    value = isEmpty(value)
      ? value
      : value.replace(RE_NEW_LINES, " ").replace(RE_HTML, "");
  else if (type === "string")
    value = isEmpty(value) ? value : value.replace(RE_NEW_LINES, " ");
  if (value.includes("&")) {
    filterDiv ??= document.createElement("div");
    filterDiv.innerHTML = value;
    value = filterDiv.textContent ?? "";
  }
  return value.replace(RE_NEW_LINES, "");
}

const escapeRegex = (s: string) => s.replace(/[/.*+?|()[\]{}\\$^-]/g, "\\$&");

function searchPattern(input: string): RegExp {
  const words = (escapeRegex(input).match(/"[^"]+"|[^ ]+/g) ?? [""]).map(
    (word) => {
      let w = word;
      if (w.charAt(0) === '"') {
        const m = w.match(/^"(.*)"$/);
        w = m ? m[1] : w;
      }
      return w.replace('"', "");
    },
  );
  return new RegExp(`^(?=.*?${words.join(")(?=.*?")}).*$`, "i");
}

// ---------------------------------------------------------------------------------------------
// Paging (ext.pager.numbers_length = 7)

type PageButton = number | "ellipsis";

function pageNumbers(page: number, pages: number): PageButton[] {
  const half = Math.floor(NUMBERS_LENGTH / 2);
  const range = (from: number, to: number) =>
    Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);
  if (pages <= NUMBERS_LENGTH) return range(0, pages);
  if (page <= half)
    return [...range(0, NUMBERS_LENGTH - 2), "ellipsis", pages - 1];
  if (page >= pages - 1 - half)
    return [0, "ellipsis", ...range(pages - (NUMBERS_LENGTH - 2), pages)];
  return [
    0,
    "ellipsis",
    ...range(page - half + 2, page + half - 1),
    "ellipsis",
    pages - 1,
  ];
}

const formatNumber = (n: number) =>
  n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");

export type Order = [column: number, dir: "asc" | "desc"][];
const DEFAULT_ORDER: Order = [[0, "asc"]];
const NO_ORDER: Order = [];

const safeHtml = (html: string) =>
  typeof document === "undefined" ? "" : sanitizeHtml(html);

export default function LegacyDataTable<Row>({
  id,
  className,
  columns,
  rows,
  initKey,
  reportName = "",
  dom = "Bfrtip",
  initialOrder = DEFAULT_ORDER,
  source = "data",
  currentOrderRef,
  pageLength = LENGTH_MENU[0],
  ordering = true,
  paging = true,
  info: showInfo = true,
  autoWidth = true,
  extraHeaders = NO_EXTRA_HEADERS,
  rowClass,
  onCellClick,
}: Props<Row>) {
  const tableRef = useRef<HTMLTableElement>(null);
  const [search, setSearch] = useState("");
  const [sortOrder, setOrder] = useState<Order>(initialOrder);
  const order = ordering ? sortOrder : NO_ORDER;
  const [length, setLength] = useState(pageLength);
  // _iDisplayStart: the first row shown.
  const [start, setStart] = useState(0);
  // Row positions after the last sort: ties keep their previous order, as in DataTables.
  const [savedMaster, setMaster] = useState<number[]>([]);
  const [widths, setWidths] = useState<{
    table: number;
    columns: number[];
    /** Set by the second measurement, after the first draw. */
    adjusted: boolean;
  } | null>(null);
  const [state, setState] = useState({ initKey, rows });
  // DataTables sizes the columns before its first draw. The body still holds the rows that
  // destroy() put back from the previous table (none the first time), and info and paging are
  // still empty, so the page around it (and whether it has a scrollbar) is as it was then.
  const [rowsBeforeInit, setRowsBeforeInit] = useState<Row[] | null>(null);

  // A new DataTable (View clicked) starts fresh; new rows alone redraw from the first page,
  // except the same rows with new data (row().data()), which keep their place and the page.
  const rowsChanged = state.initKey !== initKey || state.rows !== rows;
  if (rowsChanged) {
    const dataUpdate =
      state.initKey === initKey && !!rows && !!state.rows && rows.length === state.rows.length;
    if (dataUpdate) {
      setState({ initKey, rows });
    } else if (state.initKey !== initKey) {
      setSearch("");
      setOrder(initialOrder);
      setLength(pageLength);
      setWidths(null);
      setRowsBeforeInit(state.rows);
    }
    if (!dataUpdate) {
      setStart(0);
      setMaster(rows ? rows.map((_, i) => i) : []);
      setState({ initKey, rows });
    }
  }

  // The render that sees new rows runs to its end before React repeats it with the state set
  // above, so it must not use the old rows' positions: there may be fewer rows now.
  const master = useMemo(
    () => (rowsChanged ? (rows ?? []).map((_, i) => i) : savedMaster),
    [rowsChanged, rows, savedMaster],
  );

  // AMS sends some ids as JSON numbers, which DataTables shows as text.
  const cells = useMemo(
    () => (rows ?? []).map((row) => columns.map((c) => String(c.data(row) ?? ""))),
    [rows, columns],
  );
  const types = useMemo(
    () => columns.map((_, c) => detectType(cells.map((r) => r[c]))),
    [cells, columns],
  );
  const sortCells = useMemo(
    () =>
      columns.map((column, c) => {
        const render = column.sortData;
        return render ? cells.map((r) => render(r[c])) : null;
      }),
    [cells, columns],
  );

  const sorted = useMemo(() => {
    const position = new Map(master.map((rowIndex, pos) => [rowIndex, pos]));
    const pre = order.map(([c]) =>
      cells.map((r, i) => ORDER_PRE[types[c]](sortCells[c]?.[i] ?? r[c])),
    );
    return [...master].sort((a, b) => {
      for (let i = 0; i < order.length; i++) {
        const x = pre[i][a];
        const y = pre[i][b];
        const test = x < y ? -1 : x > y ? 1 : 0;
        if (test !== 0) return order[i][1] === "asc" ? test : -test;
      }
      return (position.get(a) ?? 0) - (position.get(b) ?? 0);
    });
  }, [master, order, cells, types, sortCells]);

  useEffect(() => {
    if (currentOrderRef) currentOrderRef.current = sorted;
  }, [currentOrderRef, sorted]);

  const searchStrings = useMemo(
    () => cells.map((r) => r.map((d, c) => filterText(d, types[c])).join("  ")),
    [cells, types],
  );

  const display = useMemo(() => {
    if (!search) return sorted;
    const pattern = searchPattern(search);
    return sorted.filter((rowIndex) => pattern.test(searchStrings[rowIndex]));
  }, [sorted, search, searchStrings]);

  // Column widths, fixed once per DataTable from a hidden copy holding the widest cell of each
  // column (_fnCalculateColumnWidths).
  useLayoutEffect(() => {
    const table = tableRef.current;
    // _fnInitComplete runs _fnAdjustColumnSizing once more for tables built from `data`, after
    // the first draw, so the final widths are measured with the first page on screen.
    if (!table || !rows || widths?.adjusted) return;
    if (!autoWidth) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- marks the first draw done, as the measured path does
      setWidths({ table: 0, columns: [], adjusted: true });
      return;
    }
    const probe = table.cloneNode(false) as HTMLTableElement;
    probe.removeAttribute("id");
    probe.removeAttribute("style");
    // The first pass only fixes the table's width when it took the slow path, which happens
    // when a header cell is hidden (_fnVisbleColumns skips display:none headers). The second
    // pass clones the table with that width still on it.
    const hiddenHeader = Array.from(table.tHead!.rows[0].cells).some(
      (th) => getComputedStyle(th).display === "none",
    );
    if (widths && hiddenHeader) probe.style.width = `${widths.table}px`;
    probe.style.visibility = "hidden";
    probe.appendChild(table.tHead!.cloneNode(true));
    const headCells = Array.from(probe.tHead!.rows[0].cells);
    headCells.forEach((th) => (th.style.width = ""));
    // Rows added after creation were not there to measure; destroy() may have put back the
    // previous table's rows, which were.
    const measuredRows = source === "added" ? (rowsBeforeInit ?? []) : rows;
    const measured =
      source === "added"
        ? measuredRows.map((row) => columns.map((c) => c.data(row) ?? ""))
        : cells;
    if (measured.length) {
      const tbody = probe.createTBody();
      const tr = tbody.insertRow();
      columns.forEach((column, c) => {
        let widest = -1;
        let max = -1;
        measured.forEach((r, i) => {
          const length = r[c]
            .replace(/<.*?>/g, "")
            .replace(/&nbsp;/g, " ").length;
          if (length > max) {
            max = length;
            widest = i;
          }
        });
        const td = document.createElement("td");
        const row = measuredRows[widest];
        const cls =
          row !== undefined
            ? column.cellClass?.(measured[widest][c], row)
            : undefined;
        if (cls) td.className = cls;
        const align = row !== undefined ? column.cellAlign?.(row) : undefined;
        if (align) td.setAttribute("align", align);
        td.innerHTML = safeHtml(measured[widest]?.[c] ?? "");
        tr.appendChild(td);
      });
    }
    const holder = document.createElement("div");
    holder.appendChild(probe);
    table.parentElement!.appendChild(holder);
    let total = 0;
    // Only the cells that belong to a column are sized and counted (_fnGetUniqueThs).
    const columnWidths = headCells.slice(0, columns.length).map((th) => {
      const style = getComputedStyle(th);
      const border =
        parseFloat(style.paddingLeft) +
        parseFloat(style.paddingRight) +
        parseFloat(style.borderLeftWidth) +
        parseFloat(style.borderRightWidth);
      const bounding = Math.ceil(th.getBoundingClientRect().width);
      total += bounding;
      return Math.max(0, bounding - border);
    });
    holder.remove();
    setWidths({
      table: total,
      columns: columnWidths,
      adjusted: source === "added" || widths !== null,
    });
  }, [rows, rowsBeforeInit, widths, cells, columns, source, autoWidth]);

  const exportData = ({
    decodeEntities,
  }: {
    decodeEntities: boolean;
  }): ExportData => ({
    header: columns.map((c) => cleanCell(c.title, decodeEntities)),
    body: display.map((rowIndex) =>
      cells[rowIndex].map((d) => cleanCell(d, decodeEntities)),
    ),
  });

  const headerRow = (initialised: boolean) => (
    <tr role={initialised ? "row" : undefined}>
      {columns.map((column, c) => {
        if (!initialised) {
          return column.titleHtml ? (
            <th
              key={c}
              scope={column.scope}
              className={column.thClassName}
              dangerouslySetInnerHTML={{ __html: column.title }}
            />
          ) : (
            <th key={c} scope={column.scope} className={column.thClassName}>
              {column.title}
            </th>
          );
        }
        const width = widths && autoWidth ? { width: `${widths.columns[c]}px` } : undefined;
        if (!ordering) {
          return (
            <th
              key={c}
              scope={column.scope}
              className={[column.thClassName, "sorting_disabled"].filter(Boolean).join(" ")}
              rowSpan={1}
              colSpan={1}
              style={width}
              dangerouslySetInnerHTML={column.titleHtml ? { __html: column.title } : undefined}
            >
              {column.titleHtml ? undefined : column.title}
            </th>
          );
        }
        // Every ordered column shows its direction; aria-sort and the label follow the first.
        const classDir = order.find(([oc]) => oc === c)?.[1];
        const dir = order[0]?.[0] === c ? order[0][1] : null;
        const sortClass =
          classDir === "asc"
            ? "sorting_asc"
            : classDir === "desc"
              ? "sorting_desc"
              : "sorting";
        const next = dir === "asc" ? "descending" : "ascending";
        return (
          <th
            key={c}
            scope={column.scope}
            className={[column.thClassName, sortClass]
              .filter(Boolean)
              .join(" ")}
            tabIndex={0}
            aria-controls={id}
            rowSpan={1}
            colSpan={1}
            aria-sort={
              dir === "asc"
                ? "ascending"
                : dir === "desc"
                  ? "descending"
                  : undefined
            }
            aria-label={`${column.titleHtml ? stripHtml(column.title) : column.title}: activate to sort column ${next}`}
            style={width}
            onClick={(e) => sortBy(c, e.shiftKey)}
            onKeyDown={(e) => e.key === "Enter" && sortBy(c, e.shiftKey)}
            dangerouslySetInnerHTML={
              column.titleHtml ? { __html: column.title } : undefined
            }
          >
            {column.titleHtml ? undefined : column.title}
          </th>
        );
      })}
      {extraHeaders.map((text, i) =>
        initialised ? (
          <th key={`extra-${i}`} rowSpan={1} colSpan={1}>
            {text}
          </th>
        ) : (
          <th key={`extra-${i}`}>{text}</th>
        ),
      )}
    </tr>
  );

  function sortBy(column: number, multi: boolean) {
    setMaster(sorted);
    // _fnSortListener with asSorting ['asc', 'desc'].
    setOrder((current): Order => {
      if (!multi) {
        const first = current[0];
        return [
          [
            column,
            first && first[0] === column && first[1] === "asc" ? "desc" : "asc",
          ],
        ];
      }
      const index = current.findIndex(([c]) => c === column);
      if (index === -1) return [...current, [column, "asc"]];
      if (current[index][1] === "asc")
        return current.map(([c, d]) => [c, c === column ? "desc" : d]);
      if (current.length === 1) return [[column, "asc"]];
      return current.filter(([c]) => c !== column);
    });
    setStart(0);
  }

  if (!rows) {
    return (
      <table className={className} id={id} ref={tableRef}>
        <thead>{headerRow(false)}</thead>
        <tbody></tbody>
      </table>
    );
  }

  // _fnVisbleColumns: header cells hidden with CSS (d-none) don't count.
  const shownColumns = columns.filter(
    (c) => !c.thClassName?.split(" ").includes("d-none"),
  ).length;
  const measuring = widths === null;
  const total = cells.length;
  const shown = display.length;
  const pages = Math.ceil(shown / length);
  const page = Math.ceil(start / length);
  const end = paging ? Math.min(start + length, shown) : shown;
  const visible = display.slice(start, end);
  const sortedColumns = new Map(
    order.map(([c], i) => [c, `sorting_${Math.min(i + 1, 3)}`]),
  );

  let info =
    shown === 0
      ? "Showing 0 to 0 of 0 entries"
      : `Showing ${formatNumber(start + 1)} to ${formatNumber(end)} of ${formatNumber(shown)} entries`;
  if (shown !== total)
    info += ` (filtered from ${formatNumber(total)} total entries)`;

  let buttonIndex = 0;
  const pageButton = (
    key: string,
    label: string,
    cls: string,
    target: number | null,
    idSuffix?: string,
  ) => {
    const disabled = cls.includes("disabled");
    return (
      <a
        key={key}
        className={`paginate_button ${cls}`}
        aria-controls={id}
        data-dt-idx={buttonIndex++}
        tabIndex={disabled ? -1 : 0}
        id={idSuffix ? `${id}_${idSuffix}` : undefined}
        onClick={() =>
          target !== null && !disabled && target < pages && setStart(target * length)
        }
        onKeyDown={(e) =>
          e.key === "Enter" &&
          target !== null &&
          !disabled &&
          target < pages &&
          setStart(target * length)
        }
      >
        {label}
      </a>
    );
  };

  return (
    <div id={`${id}_wrapper`} className="dataTables_wrapper no-footer">
      {dom === "Bfrtip" ? (
        <DataTableButtons
          tableRef={tableRef}
          title={reportName}
          tableId={id}
          getData={exportData}
        />
      ) : !paging ? null : (
        <div className="dataTables_length" id={`${id}_length`}>
          <label>
            Show{" "}
            <select
              name={`${id}_length`}
              aria-controls={id}
              className=""
              value={length}
              onChange={(e) => {
                // _fnLengthChange keeps the start row unless it runs past the end.
                const next = Number(e.target.value);
                let first = start;
                if (first + next > shown) first = Math.max(0, shown - next);
                setLength(next);
                setStart(first);
              }}
            >
              {LENGTH_MENU.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>{" "}
            entries
          </label>
        </div>
      )}
      <div id={`${id}_filter`} className="dataTables_filter">
        <label>
          Search:
          <input
            type="search"
            className=""
            placeholder=""
            aria-controls={id}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setStart(0);
            }}
          />
        </label>
      </div>
      <table
        className={`${className} dataTable no-footer`}
        id={id}
        role="grid"
        aria-describedby={showInfo ? `${id}_info` : undefined}
        style={widths && autoWidth ? { width: `${widths.table}px` } : undefined}
        ref={tableRef}
      >
        <thead>{headerRow(true)}</thead>
        {/* A new DataTable writes its cells again, so nothing typed or ticked in the old ones stays. */}
        <tbody key={initKey}>
          {measuring ? (
            (rowsBeforeInit ?? []).map((row, r) => (
              <tr key={r} className={rowClass?.(row)}>
                {columns.map((column, c) => {
                  const data = column.data(row) ?? "";
                  return (
                    <td
                      key={c}
                      className={column.cellClass?.(data, row)}
                      dangerouslySetInnerHTML={{ __html: safeHtml(data) }}
                    />
                  );
                })}
              </tr>
            ))
          ) : visible.length === 0 ? (
            <tr className="odd">
              <td
                valign="top"
                colSpan={shownColumns}
                className="dataTables_empty"
              >
                {total === 0
                  ? "No data available in table"
                  : "No matching records found"}
              </td>
            </tr>
          ) : (
            visible.map((rowIndex, i) => {
              const row = rows[rowIndex];
              return (
                <tr
                  key={rowIndex}
                  role="row"
                  className={[rowClass?.(row), i % 2 === 0 ? "odd" : "even"].filter(Boolean).join(" ")}
                >
                  {columns.map((column, c) => {
                    const data = cells[rowIndex][c];
                    const cls = [
                      column.cellClass?.(data, row),
                      sortedColumns.get(c),
                    ]
                      .filter(Boolean)
                      .join(" ");
                    if (column.render) {
                      return (
                        <td
                          key={c}
                          className={cls || undefined}
                          align={column.cellAlign?.(row)}
                          onClick={onCellClick ? (e) => onCellClick(row, e.currentTarget, e) : undefined}
                        >
                          {column.render(row)}
                        </td>
                      );
                    }
                    return (
                      <td
                        key={c}
                        className={cls || undefined}
                        align={column.cellAlign?.(row)}
                        dangerouslySetInnerHTML={{ __html: safeHtml(data) }}
                        onClick={
                          onCellClick
                            ? (e) => onCellClick(row, e.currentTarget, e)
                            : undefined
                        }
                      />
                    );
                  })}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
      {showInfo && (
        <div
          className="dataTables_info"
          id={`${id}_info`}
          role="status"
          aria-live="polite"
        >
          {measuring ? null : info}
        </div>
      )}
      {paging && (
      <div
        className="dataTables_paginate paging_simple_numbers"
        id={`${id}_paginate`}
      >
        {measuring ? null : (
          <>
            {pageButton(
              "previous",
              "Previous",
              `previous${page > 0 ? "" : " disabled"}`,
              page - 1,
              "previous",
            )}
            <span>
              {pageNumbers(page, pages).map((n, i) =>
                n === "ellipsis" ? (
                  <span key={`e${i}`} className="ellipsis">
                    …
                  </span>
                ) : (
                  pageButton(
                    `p${n}`,
                    String(n + 1),
                    page === n ? "current" : "",
                    n,
                  )
                ),
              )}
            </span>
            {/* Disabled only on the last page, so with no rows (no pages) it stays enabled. */}
            {pageButton(
              "next",
              "Next",
              `next${page === pages - 1 ? " disabled" : ""}`,
              page + 1,
              "next",
            )}
          </>
        )}
      </div>
      )}
    </div>
  );
}
