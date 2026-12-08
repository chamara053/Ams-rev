"use client";

// React port of the jQuery UI MonthPicker as configured on the original
// (MaxMonth: 0): value is mm/yyyy and future months are disabled.
import { useCallback, useEffect, useRef, useState, type InputHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { pad2, parseMonthYear } from "@/lib/reports/dates";
import { useLegacyRoot } from "./LegacyRuntime";

const MONTH_LABELS = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June", "July", "Aug.", "Sep.", "Oct.", "Nov.", "Dec."];

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  id: string;
  value: string;
  onChange: (value: string) => void;
}

const BTN = "ui-button ui-corner-all ui-widget";

function NavButton({ dir, disabled, onClick }: { dir: "prev" | "next"; disabled: boolean; onClick: () => void }) {
  return (
    <a
      className={`${BTN}${disabled ? " ui-button-disabled ui-state-disabled" : ""}`}
      role="button"
      style={{ float: dir === "prev" ? "left" : "right" }}
      title={dir === "prev" ? "Previous Year" : "Next Year"}
      onClick={() => !disabled && onClick()}
    >
      <span className={`ui-button-icon ui-icon ui-icon-circle-triangle-${dir === "prev" ? "w" : "e"}`} />
      <span className="ui-button-icon-space"> </span>
    </a>
  );
}

export default function MonthPicker({ id, value, onChange, className, ...inputProps }: Props) {
  const root = useLegacyRoot();
  const inputRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [yearsMode, setYearsMode] = useState(false);
  const [year, setYear] = useState(2000);
  const [yearsStart, setYearsStart] = useState(1996);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const [today, setToday] = useState<Date>(() => new Date(2000, 0, 1));

  const selected = parseMonthYear(value);

  const show = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const now = new Date();
    setToday(now);
    setPos({ top: r.bottom + window.scrollY + 1, left: r.left + window.scrollX });
    setYear(selected ? selected.getFullYear() : now.getFullYear());
    setYearsMode(false);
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
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const maxYear = today.getFullYear();
  const maxMonth = today.getMonth();
  const monthDisabled = (i: number) => year > maxYear || (year === maxYear && i > maxMonth);

  const picker = open && root
    ? createPortal(
        <div
          ref={pickerRef}
          id={`MonthPicker_${id}`}
          className="month-picker ui-widget ui-widget-content ui-corner-all"
          style={{ top: pos.top, left: pos.left }}
        >
          <div className="ui-widget-header month-picker-header ui-corner-all">
            <table className="month-picker-year-table">
              <tbody>
                <tr>
                  <td className="month-picker-previous">
                    <NavButton
                      dir="prev"
                      disabled={false}
                      onClick={() => (yearsMode ? setYearsStart((s) => s - 12) : setYear((y) => y - 1))}
                    />
                  </td>
                  <td className="month-picker-title">
                    <a
                      className={BTN}
                      role="button"
                      onClick={() => {
                        if (yearsMode) {
                          setYearsMode(false);
                        } else {
                          setYearsStart(year - 4);
                          setYearsMode(true);
                        }
                      }}
                    >
                      {yearsMode ? `Back to ${year}` : `Year ${year}`}
                    </a>
                  </td>
                  <td className="month-picker-next">
                    <NavButton
                      dir="next"
                      disabled={yearsMode ? yearsStart + 11 >= maxYear : year >= maxYear}
                      onClick={() => (yearsMode ? setYearsStart((s) => s + 12) : setYear((y) => y + 1))}
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div>
            <table className="month-picker-month-table">
              <tbody>
                {Array.from({ length: 4 }, (_, row) => (
                  <tr key={row}>
                    {Array.from({ length: 3 }, (_, col) => {
                      const i = row * 3 + col;
                      if (yearsMode) {
                        const y = yearsStart + i;
                        const disabled = y > maxYear;
                        const current = y === (selected?.getFullYear() ?? maxYear);
                        return (
                          <td key={i}>
                            <a
                              className={`button-${i + 1} ${BTN}${current ? " ui-state-highlight ui-state-active" : ""}${disabled ? " ui-button-disabled ui-state-disabled" : ""}`}
                              role="button"
                              onClick={() => {
                                if (disabled) return;
                                setYear(y);
                                setYearsMode(false);
                              }}
                            >
                              {y}
                            </a>
                          </td>
                        );
                      }
                      const disabled = monthDisabled(i);
                      const isSelected = !!selected && selected.getFullYear() === year && selected.getMonth() === i;
                      return (
                        <td key={i}>
                          <a
                            className={`button-${i + 1} ${BTN}${isSelected ? " ui-state-active ui-state-highlight" : ""}${disabled ? " ui-button-disabled ui-state-disabled" : ""}`}
                            role="button"
                            onClick={() => {
                              if (disabled) return;
                              onChange(`${pad2(i + 1)}/${year}`);
                              setOpen(false);
                            }}
                          >
                            {MONTH_LABELS[i]}
                          </a>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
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
        id={id}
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
