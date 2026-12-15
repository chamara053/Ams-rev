"use client";

// React port of bootstrap-datepicker with the default options used on the original
// (mm/dd/yyyy, no autoclose unless the page asks for it). Renders the plugin's markup so the original CSS applies.
import { useCallback, useEffect, useRef, useState, type InputHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { parseMdy, parseYmd, toMdySlash, toYmdSlash } from "@/lib/dates";
import { useLegacyRoot } from "./LegacyRuntime";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS_MIN = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

type View = 0 | 1 | 2 | 3 | 4; // days, months, years, decades, centuries

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  value: string;
  onChange: (value: string) => void;
  /** The plugin's format option; the default is mm/dd/yyyy. */
  format?: "mm/dd/yyyy" | "yyyy/mm/dd";
  /** The plugin's autoclose option: picking a day closes the calendar. */
  autoclose?: boolean;
  /** Same as the plugin's beforeShowDay. */
  beforeShowDay?: (d: Date) => boolean;
}

const utcStamp = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
const sameDay = (a: Date | null, b: Date) =>
  !!a && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

function Foot() {
  return (
    <tfoot>
      <tr>
        <th colSpan={7} className="today" style={{ display: "none" }}>
          Today
        </th>
      </tr>
      <tr>
        <th colSpan={7} className="clear" style={{ display: "none" }}>
          Clear
        </th>
      </tr>
    </tfoot>
  );
}

function Head({ title, onPrev, onNext, onSwitch, colspan = 5 }: { title: string; onPrev: () => void; onNext: () => void; onSwitch?: () => void; colspan?: number }) {
  return (
    <>
      <tr>
        <th colSpan={7} className="datepicker-title" style={{ display: "none" }} />
      </tr>
      <tr>
        <th className="prev" onClick={onPrev}>
          «
        </th>
        <th colSpan={colspan} className="datepicker-switch" onClick={onSwitch}>
          {title}
        </th>
        <th className="next" onClick={onNext}>
          »
        </th>
      </tr>
    </>
  );
}

export default function BootstrapDatepicker({ value, onChange, format = "mm/dd/yyyy", autoclose = false, beforeShowDay, className, ...inputProps }: Props) {
  const parse = format === "yyyy/mm/dd" ? parseYmd : parseMdy;
  const toText = format === "yyyy/mm/dd" ? toYmdSlash : toMdySlash;
  const root = useLegacyRoot();
  const inputRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>(0);
  const [viewDate, setViewDate] = useState<Date>(() => new Date(2000, 0, 1));
  const [pos, setPos] = useState({ top: 0, left: 0 });

  const selected = parse(value);

  const show = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setPos({ top: r.bottom + window.scrollY, left: r.left + window.scrollX });
    setViewDate(selected ?? new Date());
    setView(0);
    setOpen(true);
  }, [selected]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (inputRef.current?.contains(t) || pickerRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onResize = () => setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  const y = viewDate.getFullYear();
  const m = viewDate.getMonth();
  const move = (unit: "month" | "year", step: number) =>
    setViewDate(unit === "month" ? new Date(y, m + step, 1) : new Date(y + step, m, 1));

  const pickDay = (d: Date) => {
    if (beforeShowDay && !beforeShowDay(d)) return;
    onChange(toText(d));
    setViewDate(d);
    if (autoclose) setOpen(false);
  };

  const first = new Date(y, m, 1);
  const gridStart = new Date(y, m, 1 - first.getDay());
  const cells: Date[] = Array.from({ length: 42 }, (_, i) => new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i));

  const decadeStart = Math.floor(y / 10) * 10;
  const centuryStart = Math.floor(y / 100) * 100;
  const millenniumStart = Math.floor(y / 1000) * 1000;

  const spanRange = (start: number, step: number, cls: string, current: number | null, focusVal: number, onPick: (v: number) => void) =>
    Array.from({ length: 12 }, (_, i) => {
      const v = start - step + i * step;
      const classes = [cls];
      if (i === 0) classes.push("old");
      if (i === 11) classes.push("new");
      if (current !== null && current >= v && current < v + step) classes.push("active");
      if (focusVal >= v && focusVal < v + step) classes.push("focused");
      return (
        <span key={v} className={classes.join(" ")} onClick={() => onPick(v)}>
          {v}
        </span>
      );
    });

  const picker = open && root
    ? createPortal(
        <div
          ref={pickerRef}
          className="datepicker datepicker-dropdown dropdown-menu datepicker-orient-left datepicker-orient-bottom"
          style={{ top: pos.top, left: pos.left, zIndex: 10, display: "block" }}
        >
          <div className="datepicker-days" style={{ display: view === 0 ? undefined : "none" }}>
            <table className="table-condensed">
              <thead>
                <Head title={`${MONTHS[m]} ${y}`} onPrev={() => move("month", -1)} onNext={() => move("month", 1)} onSwitch={() => setView(1)} />
                <tr>
                  {DAYS_MIN.map((d) => (
                    <th key={d} className="dow">
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 6 }, (_, row) => (
                  <tr key={row}>
                    {cells.slice(row * 7, row * 7 + 7).map((d) => {
                      const classes: string[] = [];
                      if (d.getMonth() !== m && d < first) classes.push("old");
                      if (d.getMonth() !== m && d > first) classes.push("new");
                      if (sameDay(selected, d)) classes.push("active");
                      classes.push("day");
                      const enabled = !beforeShowDay || beforeShowDay(d);
                      if (!enabled) classes.push("disabled");
                      return (
                        <td key={d.getTime()} className={classes.join(" ")} data-date={utcStamp(d)} onClick={() => pickDay(d)}>
                          {d.getDate()}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
              <Foot />
            </table>
          </div>
          <div className="datepicker-months" style={{ display: view === 1 ? undefined : "none" }}>
            <table className="table-condensed">
              <thead>
                <Head title={String(y)} onPrev={() => move("year", -1)} onNext={() => move("year", 1)} onSwitch={() => setView(2)} />
              </thead>
              <tbody>
                <tr>
                  <td colSpan={7}>
                    {MONTHS_SHORT.map((name, i) => {
                      const classes = ["month"];
                      if (i === m) classes.push("focused");
                      if (selected && selected.getFullYear() === y && selected.getMonth() === i) classes.push("active");
                      return (
                        <span
                          key={name}
                          className={classes.join(" ")}
                          onClick={() => {
                            setViewDate(new Date(y, i, 1));
                            setView(0);
                          }}
                        >
                          {name}
                        </span>
                      );
                    })}
                  </td>
                </tr>
              </tbody>
              <Foot />
            </table>
          </div>
          <div className="datepicker-years" style={{ display: view === 2 ? undefined : "none" }}>
            <table className="table-condensed">
              <thead>
                <Head title={`${decadeStart}-${decadeStart + 9}`} onPrev={() => move("year", -10)} onNext={() => move("year", 10)} onSwitch={() => setView(3)} />
              </thead>
              <tbody>
                <tr>
                  <td colSpan={7}>
                    {spanRange(decadeStart, 1, "year", selected?.getFullYear() ?? null, y, (v) => {
                      setViewDate(new Date(v, m, 1));
                      setView(1);
                    })}
                  </td>
                </tr>
              </tbody>
              <Foot />
            </table>
          </div>
          <div className="datepicker-decades" style={{ display: view === 3 ? undefined : "none" }}>
            <table className="table-condensed">
              <thead>
                <Head title={`${centuryStart}-${centuryStart + 90}`} onPrev={() => move("year", -100)} onNext={() => move("year", 100)} onSwitch={() => setView(4)} />
              </thead>
              <tbody>
                <tr>
                  <td colSpan={7}>
                    {spanRange(centuryStart, 10, "decade", selected?.getFullYear() ?? null, y, (v) => {
                      setViewDate(new Date(v, m, 1));
                      setView(2);
                    })}
                  </td>
                </tr>
              </tbody>
              <Foot />
            </table>
          </div>
          <div className="datepicker-centuries" style={{ display: view === 4 ? undefined : "none" }}>
            <table className="table-condensed">
              <thead>
                <Head title={`${millenniumStart}-${millenniumStart + 900}`} onPrev={() => move("year", -1000)} onNext={() => move("year", 1000)} />
              </thead>
              <tbody>
                <tr>
                  <td colSpan={7}>
                    {spanRange(millenniumStart, 100, "century", selected?.getFullYear() ?? null, y, (v) => {
                      setViewDate(new Date(v, m, 1));
                      setView(3);
                    })}
                  </td>
                </tr>
              </tbody>
              <Foot />
            </table>
          </div>
        </div>,
        root,
      )
    : null;

  return (
    <>
      <input
        {...inputProps}
        ref={inputRef}
        className={className}
        value={value}
        onChange={() => undefined}
        onFocus={show}
        onClick={() => !open && show()}
      />
      {picker}
    </>
  );
}
