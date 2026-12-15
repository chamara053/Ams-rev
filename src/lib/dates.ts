
export const pad2 = (n: number) => ("0" + n).slice(-2);

/** yyyy/mm/dd */
export const toYmdSlash = (d: Date) => `${d.getFullYear()}/${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}`;

/** dd/mm/yyyy */
export const toDmySlash = (d: Date) => `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;

/** mm/dd/yyyy (bootstrap-datepicker's default) */
export const toMdySlash = (d: Date) => `${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}/${d.getFullYear()}`;

/** yyyy-mm-dd */
export const toYmdDash = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** Parses mm/dd/yyyy, or returns null. */
export function parseMdy(text: string): Date | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!m) return null;
  const d = new Date(Number(m[3]), Number(m[1]) - 1, Number(m[2]));
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Parses yyyy/mm/dd, or returns null. */
export function parseYmd(text: string): Date | null {
  // bootstrap-datepicker splits on any separator, so 2017-01-01 reads like 2017/01/01.
  const m = /^(\d{4})\W+(\d{1,2})\W+(\d{1,2})$/.exec(text.trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Parses mm/yyyy into the 1st of that month. */
export function parseMonthYear(text: string): Date | null {
  const m = /^(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!m) return null;
  return new Date(Number(m[2]), Number(m[1]) - 1, 1);
}

export const lastDayOfMonth = (year: number, monthIndex: number) => new Date(year, monthIndex + 1, 0);

export const SHORT_DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
