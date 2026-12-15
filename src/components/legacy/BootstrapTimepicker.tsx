"use client";

// React port of Eonasdan bootstrap-datetimepicker 4.17.47 as the original uses it for times:
//   $('.timepicker').datetimepicker({ format: 'HH:mm', ignoreReadonly: true, stepping: 1,
//     icons: { up: 'fa fa-angle-up', down: 'fa fa-angle-down' } })
// The widget opens on focus, is inserted after the input and positioned against the nearest
// positioned ancestor, and closes on blur. Markup follows the plugin so its CSS applies.
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
} from "react";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  value: string;
  onChange: (value: string) => void;
  /**
   * Like "dp.change": called after onChange when the plugin's own time changes, which is not
   * the case when the page writes the input or when show() re-reads an unchanged time.
   */
  onDateChange?: (value: string) => void;
  /** The widgetPositioning option, "auto" for both unless the page sets it. */
  horizontal?: "auto" | "left" | "right";
  vertical?: "auto" | "top" | "bottom";
}

type View = "picker" | "hours" | "minutes";

const DAY = 24 * 60;
const pad = (n: number) => String(n).padStart(2, "0");
const format = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

/** moment(text, "HH:mm") without strict mode: leading digits for hours, then for minutes. */
function parse(text: string): number | null {
  const match = /^\D*(\d{1,2})\D*(\d{1,2})?/.exec(text.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = match[2] ? Number(match[2]) : 0;
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

const nowMinutes = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};

const stop = (e: MouseEvent) => {
  e.preventDefault();
  e.stopPropagation();
};

export default function BootstrapTimepicker({
  value,
  onChange,
  onDateChange,
  horizontal = "auto",
  vertical: verticalOption = "auto",
  onFocus,
  onBlur,
  onKeyDown,
  ...inputProps
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const widgetRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("picker");
  const [place, setPlace] = useState<{ vertical: "top" | "bottom"; style: CSSProperties }>({
    vertical: "bottom",
    style: {},
  });
  // The plugin's own date; the input shows it formatted.
  const [time, setTime] = useState<number | null>(() => parse(value));

  const set = useCallback(
    (minutes: number | null) => {
      if (minutes === null) {
        setTime(null);
        onChange("");
        if (time !== null) onDateChange?.("");
        return;
      }
      const next = ((minutes % DAY) + DAY) % DAY;
      setTime(next);
      onChange(format(next));
      if (next !== time) onDateChange?.(format(next));
    },
    [onChange, onDateChange, time],
  );

  // Initialisation reads the input and writes it back in the plugin's format.
  const initialised = useRef(false);
  useEffect(() => {
    if (initialised.current) return;
    initialised.current = true;
    const parsed = parse(value);
    if (parsed !== null && format(parsed) !== value) onChange(format(parsed));
  }, [value, onChange]);

  const show = () => {
    if (open) return;
    // show() parses whatever the input holds now, or takes the current time when it is empty.
    if (value.trim()) {
      const parsed = parse(value);
      if (parsed !== null) set(parsed);
      else if (time !== null) onChange(format(time));
    } else {
      set(nowMinutes());
    }
    setView("picker");
    setOpen(true);
  };

  const hide = () => {
    setOpen(false);
    inputRef.current?.blur();
  };

  // place(): below the input unless there is no room, against the first positioned ancestor.
  const placeWidget = useCallback(() => {
    const input = inputRef.current;
    const widget = widgetRef.current;
    if (!input || !widget) return;
    let container: HTMLElement | null = input.parentElement;
    while (container && getComputedStyle(container).position === "static") container = container.parentElement;
    if (!container) return;
    const rect = input.getBoundingClientRect();
    const offsetTop = rect.top + window.scrollY;
    const offsetLeft = rect.left + window.scrollX;
    const style = getComputedStyle(input);
    const parentRect = container.getBoundingClientRect();
    const parentStyle = getComputedStyle(container);
    // jQuery position(): relative to the offset parent's padding box, less the element's margin.
    const top = rect.top - parentRect.top - parseFloat(parentStyle.borderTopWidth) - parseFloat(style.marginTop);
    const left = rect.left - parentRect.left - parseFloat(parentStyle.borderLeftWidth) - parseFloat(style.marginLeft);
    const height = widget.offsetHeight;
    const vertical =
      verticalOption !== "auto"
        ? verticalOption
        : offsetTop + 1.5 * height >= window.innerHeight + window.scrollY && height + input.offsetHeight < offsetTop
          ? "top"
          : "bottom";
    const parentWidth = container.clientWidth - parseFloat(parentStyle.paddingLeft) - parseFloat(parentStyle.paddingRight);
    const right =
      horizontal === "auto"
        ? parentWidth < offsetLeft + widget.offsetWidth / 2 && offsetLeft + widget.offsetWidth > document.documentElement.clientWidth
        : horizontal === "right";
    setPlace({
      vertical,
      style: {
        top: vertical === "top" ? "auto" : top + input.offsetHeight,
        bottom: vertical === "top" ? container.offsetHeight - top : "auto",
        left: right ? "auto" : left,
        right: right ? container.offsetWidth - input.offsetWidth - left : "auto",
      },
    });
  }, [horizontal, verticalOption]);

  useLayoutEffect(() => {
    if (!open) return;
    placeWidget();
    window.addEventListener("resize", placeWidget);
    return () => window.removeEventListener("resize", placeWidget);
  }, [open, placeWidget]);

  const current = time ?? 0;
  const hours = Math.floor(current / 60);
  const minutes = current % 60;

  const keyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    const other = e.altKey || e.metaKey || e.shiftKey;
    let handled = true;
    if (e.key === "ArrowUp" && !other) {
      if (open) set((time ?? nowMinutes()) + (e.ctrlKey ? 60 : 1));
    } else if (e.key === "ArrowDown" && !other) {
      if (!open && !e.ctrlKey) show();
      else if (open) set((time ?? nowMinutes()) - (e.ctrlKey ? 60 : 1));
    } else if ((e.key === "Enter" || e.key === "Escape") && !other && !e.ctrlKey) {
      hide();
    } else if (e.key.toLowerCase() === "t" && !other && !e.ctrlKey) {
      set(nowMinutes());
    } else if (e.key === "Delete" && !other && !e.ctrlKey) {
      set(null);
    } else {
      handled = false;
    }
    if (handled) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const action = (fn: () => void) => (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    fn();
  };

  const grid = (values: number[], kind: "hour" | "minute", pick: (n: number) => void) => {
    const rows: number[][] = [];
    for (let i = 0; i < values.length; i += 4) rows.push(values.slice(i, i + 4));
    return (
      <table className="table-condensed">
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              {row.map((n) => (
                <td
                  key={n}
                  data-action={kind === "hour" ? "selectHour" : "selectMinute"}
                  className={kind}
                  onClick={action(() => {
                    pick(n);
                    setView("picker");
                  })}
                >
                  {pad(n)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  const arrow = (title: string, dataAction: string, dir: "up" | "down", fn: () => void) => (
    <a href="#" tabIndex={-1} title={title} className="btn" data-action={dataAction} onClick={action(fn)}>
      <span className={`fa fa-angle-${dir}`} />
    </a>
  );

  return (
    <>
      <input
        {...inputProps}
        ref={inputRef}
        value={value}
        onChange={() => undefined}
        onFocus={(e) => {
          onFocus?.(e);
          show();
        }}
        onBlur={(e) => {
          onBlur?.(e);
          setOpen(false);
        }}
        onKeyDown={keyDown}
        onKeyUp={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
      />
      {open && (
        <div
          ref={widgetRef}
          className={`bootstrap-datetimepicker-widget dropdown-menu usetwentyfour ${place.vertical}${place.style.left === "auto" ? " pull-right" : ""}`}
          style={place.style}
          onMouseDown={stop}
        >
          <ul className="list-unstyled">
            <li className="picker-switch accordion-toggle">
              <table className="table-condensed">
                <tbody>
                  <tr />
                </tbody>
              </table>
            </li>
            <li>
              <div className="timepicker">
                <div className="timepicker-picker" style={view === "picker" ? undefined : { display: "none" }}>
                  <table className="table-condensed">
                    <tbody>
                      <tr>
                        <td>{arrow("Increment Hour", "incrementHours", "up", () => set(current + 60))}</td>
                        <td className="separator" />
                        <td>{arrow("Increment Minute", "incrementMinutes", "up", () => set(current + 1))}</td>
                      </tr>
                      <tr>
                        <td>
                          <span
                            className="timepicker-hour"
                            data-time-component="hours"
                            title="Pick Hour"
                            data-action="showHours"
                            onClick={action(() => setView("hours"))}
                          >
                            {pad(hours)}
                          </span>
                        </td>
                        <td className="separator">:</td>
                        <td>
                          <span
                            className="timepicker-minute"
                            data-time-component="minutes"
                            title="Pick Minute"
                            data-action="showMinutes"
                            onClick={action(() => setView("minutes"))}
                          >
                            {pad(minutes)}
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td>{arrow("Decrement Hour", "decrementHours", "down", () => set(current - 60))}</td>
                        <td className="separator" />
                        <td>{arrow("Decrement Minute", "decrementMinutes", "down", () => set(current - 1))}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="timepicker-hours" style={view === "hours" ? undefined : { display: "none" }}>
                  {grid(
                    Array.from({ length: 24 }, (_, i) => i),
                    "hour",
                    (h) => set(h * 60 + minutes),
                  )}
                </div>
                <div className="timepicker-minutes" style={view === "minutes" ? undefined : { display: "none" }}>
                  {grid(
                    Array.from({ length: 12 }, (_, i) => i * 5),
                    "minute",
                    (m) => set(hours * 60 + m),
                  )}
                </div>
              </div>
            </li>
          </ul>
        </div>
      )}
    </>
  );
}
