"use client";

// React port of bootstrap-select 1.13.1 (live search, option subtext).
// Renders the plugin's markup so the original CSS applies.
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

export interface SelectOption {
  value: string;
  text: string;
  subtext?: string;
}

interface Props {
  id: string;
  options: SelectOption[];
  value: string | null;
  onChange: (value: string) => void;
  /** Like "show.bs.select". */
  onShow?: () => void;
  /**
   * The original disables the native select without refreshing the widget, so the
   * menu still opens but picking an item does nothing.
   */
  nativeDisabled?: boolean;
  liveSearch?: boolean;
}

export default function BootstrapSelect({ id, options, value, onChange, onShow, nativeDisabled, liveSearch = true }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [maxHeight, setMaxHeight] = useState<number | null>(null);
  const [buttonHeight, setButtonHeight] = useState(38);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value) ?? null;
  const placeholder = !selected;
  const title = selected ? selected.text : "Nothing selected";

  const needle = search.trim().toLowerCase();
  const visible = needle
    ? options.filter((o) => `${o.text}${o.subtext ?? ""}`.toLowerCase().includes(needle))
    : options;
  // bootstrap-select's auto sizing: with more than 3 entries keep room for 3 rows
  // (32px rows + 22px menu extras - 2). The menu adds the 46px search box; the inner
  // list subtracts the 18px menu padding and borders.
  const listMin = visible.length > 3 ? 32 * 3 + 22 - 2 : 0;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("click", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return;
    // Fill the space below the button, like bootstrap-select.
    const rect = buttonRef.current.getBoundingClientRect();
    setMaxHeight(Math.max(120, window.innerHeight - rect.bottom - 22));
    setButtonHeight(buttonRef.current.offsetHeight);
    searchRef.current?.focus();
  }, [open]);

  const toggle = () => {
    if (!open) {
      onShow?.();
      setSearch("");
    }
    setOpen((o) => !o);
  };

  const pick = (option: SelectOption) => {
    setOpen(false);
    buttonRef.current?.focus();
    if (nativeDisabled || option.value === value) return;
    onChange(option.value);
  };

  return (
    <div ref={rootRef} className={`dropdown bootstrap-select form-control show-tick custom-select${open ? " show" : ""}`}>
      <select
        id={id}
        data-live-search={liveSearch ? "true" : undefined}
        className="selectpicker form-control show-tick custom-select"
        tabIndex={-98}
        disabled={nativeDisabled}
        style={nativeDisabled ? { opacity: 0.5 } : undefined}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} data-subtext={o.subtext}>
            {o.text}
          </option>
        ))}
      </select>
      <button
        ref={buttonRef}
        type="button"
        className={`btn dropdown-toggle${placeholder ? " bs-placeholder" : ""} btn-light`}
        role="button"
        data-id={id}
        title={title}
        aria-expanded={open}
        onClick={toggle}
      >
        <div className="filter-option">
          <div className="filter-option-inner">
            <div className="filter-option-inner-inner">{title}</div>
          </div>{" "}
        </div>
      </button>
      <div
        className={`dropdown-menu${open ? " show" : " "}`}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        style={
          open
            ? {
                maxHeight: maxHeight ?? undefined,
                minHeight: listMin + 46,
                overflow: "hidden",
                position: "absolute",
                willChange: "transform",
                top: 0,
                left: 0,
                transform: `translate3d(0px, ${buttonHeight}px, 0px)`,
              }
            : undefined
        }
        x-placement={open ? "bottom-start" : undefined}
      >
        {liveSearch && (
          <div className="bs-searchbox">
            <input
              ref={searchRef}
              type="text"
              className="form-control"
              autoComplete="off"
              role="textbox"
              aria-label="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}
        <div
          className="inner show"
          role="listbox"
          id={listId}
          aria-expanded={open}
          tabIndex={-1}
          style={open ? { maxHeight: maxHeight !== null ? maxHeight - 64 : undefined, overflowY: "auto", minHeight: Math.max(listMin - 18, 0) } : undefined}
        >
          <ul className="dropdown-menu inner show">
            {visible.map((o) => {
              const isSel = o.value === value;
              return (
                <li key={o.value} className={isSel ? "selected active" : undefined}>
                  <a
                    role="option"
                    className={`dropdown-item${isSel ? " selected active" : ""}`}
                    aria-disabled="false"
                    tabIndex={0}
                    aria-selected={isSel}
                    onClick={() => pick(o)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        pick(o);
                      }
                    }}
                  >
                    <span className=" bs-ok-default check-mark" />
                    <span className="text">
                      {o.text}
                      {o.subtext && <small className="text-muted">{o.subtext}</small>}
                    </span>
                  </a>
                </li>
              );
            })}
            {needle && visible.length === 0 && <li className="no-results">No results matched &quot;{search}&quot;</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
