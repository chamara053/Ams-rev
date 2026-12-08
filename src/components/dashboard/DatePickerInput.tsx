"use client";

import { useEffect, useMemo, useRef, useState } from "react";

interface DatePickerInputProps {
  value: string; // "YYYY/MM/DD" or ""
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function formatYMD(year: number, monthIndex0: number, day: number) {
  return `${year}/${pad2(monthIndex0 + 1)}/${pad2(day)}`;
}

function parseYMD(val: string): Date | null {
  const match = /^(\d{4})\/(\d{2})\/(\d{2})$/.exec(val.trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]) - 1;
  const d = Number(match[3]);
  const dt = new Date(y, m, d);
  if (
    dt.getFullYear() !== y ||
    dt.getMonth() !== m ||
    dt.getDate() !== d
  ) {
    return null;
  }
  return dt;
}

interface CalendarCell {
  year: number;
  monthIndex0: number;
  day: number;
  inCurrentMonth: boolean;
  formatted: string;
}

export default function DatePickerInput({
  value,
  onChange,
  placeholder = "",
  ariaLabel,
}: DatePickerInputProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const parsedSelected = useMemo(() => parseYMD(value), [value]);

  const [viewYear, setViewYear] = useState<number>(() =>
    parsedSelected ? parsedSelected.getFullYear() : 2026
  );
  const [viewMonth, setViewMonth] = useState<number>(() =>
    parsedSelected ? parsedSelected.getMonth() : 10 // November (0-indexed)
  );

  // Jump the calendar to a newly entered valid date (adjusted during render, not in an effect)
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    if (parsedSelected) {
      setViewYear(parsedSelected.getFullYear());
      setViewMonth(parsedSelected.getMonth());
    }
  }

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const cells = useMemo<CalendarCell[]>(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDayOfMonth.getDay(); // 0 (Sun) - 6 (Sat)
    const daysInCurrentMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const result: CalendarCell[] = [];

    // Leading days from previous month
    const prevMonthDate = new Date(viewYear, viewMonth - 1, 1);
    for (let i = startWeekday - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i;
      const y = prevMonthDate.getFullYear();
      const m = prevMonthDate.getMonth();
      result.push({
        year: y,
        monthIndex0: m,
        day,
        inCurrentMonth: false,
        formatted: formatYMD(y, m, day),
      });
    }

    // Current month days
    for (let day = 1; day <= daysInCurrentMonth; day++) {
      result.push({
        year: viewYear,
        monthIndex0: viewMonth,
        day,
        inCurrentMonth: true,
        formatted: formatYMD(viewYear, viewMonth, day),
      });
    }

    // Trailing days from next month to fill complete weeks (up to 42 cells)
    const nextMonthDate = new Date(viewYear, viewMonth + 1, 1);
    const totalNeeded = result.length > 35 ? 42 : 35;
    let nextDay = 1;
    while (result.length < totalNeeded) {
      const y = nextMonthDate.getFullYear();
      const m = nextMonthDate.getMonth();
      result.push({
        year: y,
        monthIndex0: m,
        day: nextDay,
        inCurrentMonth: false,
        formatted: formatYMD(y, m, nextDay),
      });
      nextDay++;
    }

    return result;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectCell = (cell: CalendarCell) => {
    onChange(cell.formatted);
    setViewYear(cell.year);
    setViewMonth(cell.monthIndex0);
    setOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative z-10 min-w-0 flex-1">
      <input
        type="text"
        value={value}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={`h-10 w-full rounded border bg-white px-3 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none ${
          open
            ? "border-2 border-sky-400 bg-sky-50/40"
            : "border-gray-300"
        }`}
      />

      {open && (
        <div className="absolute left-0 top-11 z-40 w-96 max-w-[calc(100vw-2rem)] rounded border border-gray-300 bg-white p-3 shadow-lg">
          {/* Small top pointer arrow */}
          <div
            aria-hidden="true"
            className="absolute -top-1.5 left-4 h-3 w-3 rotate-45 border-l border-t border-gray-300 bg-white"
          />

          {/* Month / Year Header */}
          <div className="mb-2 flex items-center justify-between px-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="rounded px-2 py-1 text-sm font-medium text-gray-600 hover:bg-gray-100"
            >
              &laquo;
            </button>
            <span className="text-base font-bold text-gray-900">
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="rounded px-2 py-1 text-sm font-medium text-gray-600 hover:bg-gray-100"
            >
              &raquo;
            </button>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 text-center">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-2 text-sm font-bold text-gray-900"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Days */}
          <div className="mt-0.5 grid grid-cols-7 gap-y-1 text-center">
            {cells.map((cell, idx) => {
              const isSelected = value === cell.formatted;
              return (
                <button
                  key={`${cell.formatted}-${idx}`}
                  type="button"
                  onClick={() => handleSelectCell(cell)}
                  className={`mx-auto flex h-7 w-8 items-center justify-center rounded text-xs transition ${
                    isSelected
                      ? "bg-blue-600 font-semibold text-white"
                      : cell.inCurrentMonth
                        ? "text-gray-800 hover:bg-gray-100"
                        : "text-gray-400 hover:bg-gray-50"
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}