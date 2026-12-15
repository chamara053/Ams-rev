import { lastDayOfMonth, pad2, parseMonthYear, toYmdSlash } from "@/lib/dates";
import type { OverTimeMargin } from "@/types/reports";

/** The month the report pages start with, as mm/yyyy. */
export function currentMonth(): string {
  const today = new Date();
  return `${pad2(today.getMonth() + 1)}/${today.getFullYear()}`;
}

/** First and last day of an mm/yyyy month as yyyy/mm/dd, or null when no month is picked. */
export function monthRange(month: string): { start: string; end: string } | null {
  const first = parseMonthYear(month);
  if (!first) return null;
  return { start: toYmdSlash(first), end: toYmdSlash(lastDayOfMonth(first.getFullYear(), first.getMonth())) };
}

export const OVER_TIME_MARGINS: { value: OverTimeMargin; text: string }[] = [
  { value: "lessthan80", text: "Less Than 80" },
  { value: "morethan80", text: "More Than 80" },
];

/** Export to Excel: the printed area's HTML saved with an .xls name, which Excel opens as a sheet. */
export function exportPrintArea(fileName: string) {
  const html = document.getElementById("print")?.innerHTML ?? "";
  const file = new Blob([html], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// The print rules the pages carry in their own <style>.

const PRINT_AREA_ONLY = `
    #print, #print * {
      visibility: visible;
      height: auto !important;
      overflow-x: visible !important;
    }
    #print {
      position: absolute;
      left: 0;
      top: 0;
    }`;

// The original's plain "body *" also clears the heading and paragraph margins. The legacy styles
// are scoped under .ams-legacy here, so the selector needs that class to still win.
const NO_MARGINS = `body *, body .ams-legacy * {
      visibility: hidden;
      margin: 0;
    }`;

/** Skilled and NVQ reports: no margins and a table without padding. */
export const compactPrintStyle = (tableId: string) => `
  @media print {
    ${NO_MARGINS}${PRINT_AREA_ONLY}
    #${tableId} {
      border: 0px;
      border-collapse: collapse;
      border-spacing: 0px;
      padding: 0px;
      margin: 0;
    }
    #${tableId} td, #${tableId} th {
      padding: 0px;
      margin: 0;
    }
  }
`;

// On these pages the original prints a copy of #print placed inside #print, which leaves the
// copy as narrow as its content allows.
const NARROW_PRINT_AREA = `
    #print {
      width: min-content;
    }`;

/** Casual and trainee reports: an A4 portrait page filled by the table. */
export const FULL_PAGE_PRINT_STYLE = `
  .landscape-page {
    page: orientation-landscape;
  }
  .portrait-page {
    page: orientation-portrait;
  }
  @page orientation-portrait {
    size: A4 portrait;
  }
  @page orientation-landscape {
    size: A4 landscape;
  }
  @media print {
    body * {
      visibility: hidden;
    }${PRINT_AREA_ONLY}${NARROW_PRINT_AREA}
    #tableMain {
      width: 100%;
      height: 90vh;
      border: solid;
      table-layout: fixed;
    }
  }
`;

/** Over Time Report for all employees. The original styles body, which is .ams-legacy here. */
export const ALL_EMPLOYEES_STYLE = `
  .ams-legacy {
    margin: 0;
    padding: 0;
    background-color: #FAFAFA;
    font: 12pt "Tahoma";
  }
  @page {
    size: A4;
    margin: 0;
  }
  @media print {
    ${NO_MARGINS}${PRINT_AREA_ONLY}${NARROW_PRINT_AREA}
    #tableMain {
      border: 0px;
      border-spacing: 0px;
      padding: 0px;
      margin: 0;
    }
  }
`;
