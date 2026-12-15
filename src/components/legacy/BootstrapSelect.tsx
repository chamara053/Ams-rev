"use client";

// React port of bootstrap-select 1.13.1 (live search, option subtext).
// Renders the plugin's markup so the original CSS applies.
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { listMinHeight, measureMenu, menuMetrics, popperPosition, type MenuSize, type PopperPosition } from "./selectSizing";

export interface SelectOption {
  value: string;
  text: string;
  subtext?: string;
}

interface Props {
  id: string;
  /** The native select's name attribute. */
  name?: string;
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
  /**
   * DisableEnableElements(select, false) followed by selectpicker('refresh'): the widget itself
   * is disabled and its button cannot be opened.
   */
  disabled?: boolean;
  liveSearch?: boolean;
  /** data-dropup-auto="false": the menu always opens below. */
  dropupAuto?: boolean;
  /** The select's title attribute: shown while nothing is picked, with a hidden bs-title-option. */
  title?: string;
  /** The native select's classes, which the plugin copies to its wrapper (without selectpicker). */
  selectClassName?: string;
}

export default function BootstrapSelect({
  id,
  name,
  options,
  value,
  onChange,
  onShow,
  nativeDisabled,
  disabled = false,
  liveSearch = true,
  dropupAuto = true,
  title: placeholderTitle,
  selectClassName = "selectpicker form-control show-tick custom-select",
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [size, setSize] = useState<MenuSize | null>(null);
  const [position, setPosition] = useState<PopperPosition | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value) ?? null;
  const placeholder = !selected;
  const title = selected ? selected.text : (placeholderTitle ?? "Nothing selected");
  const wrapperClasses = selectClassName
    .split(" ")
    .filter((c) => c && c !== "selectpicker")
    .join(" ");
  const searchHeight = liveSearch ? 46 : 0;

  const needle = search.trim().toLowerCase();
  const visible = needle
    ? options.filter((o) => `${o.text}${o.subtext ?? ""}`.toLowerCase().includes(needle))
    : options;
  // bootstrap-select's auto sizing: with more than 3 entries keep room for 3 rows
  // (32px rows + 22px menu extras - 2). The menu adds the 46px search box; the inner
  // list subtracts the 18px menu padding and borders.
  const metrics = size?.metrics ?? menuMetrics(null);
  const listMin = listMinHeight(visible.length, metrics);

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
    if (!open) return;
    searchRef.current?.focus();
  }, [open]);

  // setMenuSize() runs on open and again on refresh, when the options arrive.
  useLayoutEffect(() => {
    if (!open || !rootRef.current) return;
    setSize(measureMenu(rootRef.current, visible.length, dropupAuto));
  }, [open, visible.length, dropupAuto]);

  // Popper places the menu once it has its size, and again when the list changes.
  useLayoutEffect(() => {
    if (!open || !rootRef.current || !buttonRef.current || !menuRef.current) return;
    setPosition(popperPosition(rootRef.current, buttonRef.current, menuRef.current, !!size?.dropup));
  }, [open, size, visible.length]);
  const maxHeight = size?.maxHeight ?? null;
  const dropup = open && !!size?.dropup;

  const toggle = () => {
    if (disabled) return;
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
    <div ref={rootRef} className={`dropdown bootstrap-select ${disabled ? "disabled " : ""}${wrapperClasses}${dropup ? " dropup" : ""}${open ? " show" : ""}`}>
      <select
        id={id}
        name={name}
        data-live-search={liveSearch ? "true" : undefined}
        title={placeholderTitle}
        className={selectClassName}
        tabIndex={-98}
        disabled={nativeDisabled || disabled}
        style={nativeDisabled || disabled ? { opacity: 0.5 } : undefined}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      >
        {placeholderTitle !== undefined && <option className="bs-title-option" value="" />}
        {options.map((o) => (
          <option key={o.value} value={o.value} data-subtext={o.subtext}>
            {o.text}
          </option>
        ))}
      </select>
      <button
        ref={buttonRef}
        type="button"
        className={`btn dropdown-toggle${disabled ? " disabled" : ""}${placeholder ? " bs-placeholder" : ""} btn-light`}
        data-toggle="dropdown"
        role="button"
        data-id={id}
        tabIndex={disabled ? -1 : undefined}
        aria-disabled={disabled ? "true" : undefined}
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
        ref={menuRef}
        className={`dropdown-menu${open ? " show" : " "}`}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        style={
          open
            ? {
                maxHeight: maxHeight ?? undefined,
                minHeight: listMin + searchHeight,
                overflow: "hidden",
                position: "absolute",
                willChange: "transform",
                top: 0,
                left: 0,
                transform: `translate3d(${position?.x ?? 0}px, ${position?.y ?? 0}px, 0px)`,
              }
            : undefined
        }
        x-placement={open ? (position?.placement ?? (dropup ? "top-start" : "bottom-start")) : undefined}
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
          style={open ? { maxHeight: maxHeight !== null ? maxHeight - metrics.padding - searchHeight : undefined, overflowY: "auto", minHeight: Math.max(listMin - metrics.padding, 0) } : undefined}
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
