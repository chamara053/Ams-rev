"use client";

import { Fragment, useState, type RefObject } from "react";
import {
  copyTable,
  downloadCsv,
  downloadExcel,
  downloadPdf,
  printTable,
  readTable,
  type ExportData,
} from "./tableExport";
import "@/styles/datatables-buttons.css";

type ButtonKind = "copy" | "csv" | "excel" | "pdf" | "print";

const BUTTONS: { kind: ButtonKind; label: string; className: string }[] = [
  { kind: "copy", label: "Copy", className: "buttons-copy buttons-html5" },
  { kind: "csv", label: "CSV", className: "buttons-csv buttons-html5" },
  { kind: "excel", label: "Excel", className: "buttons-excel buttons-html5" },
  { kind: "pdf", label: "PDF", className: "buttons-pdf buttons-html5" },
  { kind: "print", label: "Print", className: "buttons-print" },
];

interface Props {
  /** The table being exported. */
  tableRef: RefObject<HTMLTableElement | null>;
  /**
   * Every row that matches the current search, in the current order, as cell text. The original
   * exports all of them, not only the page on screen. Leave it out when the table shows every row.
   */
  getData?: (options: { decodeEntities: boolean }) => ExportData;
  /** The page's reportName, used as the title and file name ("User list", "My tasks list"...). */
  title: string;
  /** The table's id, for aria-controls as on the original buttons. */
  tableId: string;
}

/**
 * The export buttons DataTables adds above the original list tables (dom: 'Bfrtip'), with the
 * same markup and classes so the original button styles apply.
 */
export default function DataTableButtons({
  tableRef,
  title,
  tableId,
  getData,
}: Props) {
  const [processing, setProcessing] = useState<ButtonKind | null>(null);

  async function run(kind: ButtonKind, button: HTMLButtonElement) {
    const table = tableRef.current;
    if (!table || processing) return;
    setProcessing(kind);
    try {
      const read = (decodeEntities: boolean) =>
        getData
          ? getData({ decodeEntities })
          : readTable(table, { decodeEntities });
      if (kind === "print") printTable(table.className, read(false), title);
      else {
        const data = read(true);
        if (kind === "copy")
          await copyTable(data, title, table.parentElement ?? document.body);
        if (kind === "csv") downloadCsv(data);
        if (kind === "excel") await downloadExcel(data, title);
        if (kind === "pdf") await downloadPdf(data, title);
      }
    } finally {
      setProcessing(null);
      button.blur();
    }
  }

  return (
    <div className="dt-buttons">
      {/* The original has a space between the buttons, which adds to their gap. */}
      {BUTTONS.map(({ kind, label, className }, index) => (
        <Fragment key={kind}>
          {index > 0 && " "}
          <button
            type="button"
            tabIndex={0}
            aria-controls={tableId}
            className={`dt-button ${className}${processing === kind ? " processing" : ""}`}
            onClick={(event) => {
              event.preventDefault();
              void run(kind, event.currentTarget);
            }}
          >
            <span>{label}</span>
          </button>
        </Fragment>
      ))}
    </div>
  );
}
