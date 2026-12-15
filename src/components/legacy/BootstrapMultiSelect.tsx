"use client";

// bootstrap-select 1.13.1 on a <select multiple> with option groups, as the original list
// pages use it: data-live-search="true" data-actions-box="true" data-selected-text-format="count".
// Renders the plugin's markup so the original CSS applies.
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useLegacyRoot } from "./LegacyRuntime";
import { listMinHeight, measureMenu, menuMetrics, popperPosition, type MenuSize, type PopperPosition } from "./selectSizing";

export interface SelectGroup {
  /** null for options that sit directly in the select, outside any optgroup. */
  label: string | null;
  options: { value: string; text: string; subtext?: string }[];
}

interface Props {
  id: string;
  groups: SelectGroup[];
  value: string[];
  onChange: (value: string[]) => void;
  /** Like "show.bs.select". */
  onShow?: () => void;
  /** data-selected-text-format: "count" on the list pages; the plugin's default lists the picked texts. */
  selectedTextFormat?: "count" | "values";
}

// .bs-actionsbox height: the small button group plus the box's padding.
const ACTIONS_HEIGHT = 35;

export default function BootstrapMultiSelect({ id, groups, value, onChange, onShow, selectedTextFormat = "count" }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [size, setSize] = useState<MenuSize | null>(null);
  const [minWidth, setMinWidth] = useState<number | null>(null);
  const [position, setPosition] = useState<PopperPosition | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const legacyRoot = useLegacyRoot();
  const listId = useId();

  const all = groups.flatMap((g) => g.options);
  const selected = all.filter((o) => value.includes(o.value));
  // selectedTextFormat "count": one item shows its text, more show the count.
  const title =
    selected.length === 0
      ? "Nothing selected"
      : selectedTextFormat === "values" || selected.length === 1
        ? selected.map((o) => o.text).join(", ")
        : `${selected.length} items selected`;

  const needle = search.trim().toLowerCase();
  const visibleGroups = groups
    .map((g) => ({ ...g, options: needle ? g.options.filter((o) => `${o.text}${o.subtext ?? ""}`.toLowerCase().includes(needle)) : g.options }))
    .filter((g) => g.options.length > 0);
  const visibleOptions = visibleGroups.flatMap((g) => g.options);
  const metrics = size?.metrics ?? menuMetrics(null);
  const listMin = listMinHeight(visibleOptions.length, metrics);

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

  // setMenuSize() on open and on refresh; the list's <li>s include group headers and dividers.
  const itemCount = visibleGroups.reduce((n, g, gi) => n + g.options.length + (g.label === null ? 0 : gi > 0 ? 2 : 1), 0);
  useLayoutEffect(() => {
    if (!open || !rootRef.current) return;
    setSize(measureMenu(rootRef.current, itemCount));
  }, [open, itemCount]);
  const maxHeight = size?.maxHeight ?? null;
  const dropup = open && !!size?.dropup;
  // Popper places the menu once it has its size and width, and again when the list changes.
  useLayoutEffect(() => {
    if (!open || !rootRef.current || !buttonRef.current || !menuRef.current) return;
    setPosition(popperPosition(rootRef.current, buttonRef.current, menuRef.current, dropup));
  }, [open, dropup, size, itemCount, minWidth]);

  // liHeight(): when the list needs a scrollbar, the menu keeps the width of a test menu holding
  // the widest option and the actions box, plus the scrollbar.
  useLayoutEffect(() => {
    const inner = innerRef.current;
    const host = legacyRoot ?? document.body;
    if (!open || !inner || !rootRef.current) return;
    if (inner.scrollHeight <= inner.clientHeight) {
      setMinWidth(null);
      return;
    }
    const length = (o: (typeof all)[number]) => o.text.length + (o.subtext?.length ?? 0);
    const widest = all.reduce((a, b) => (length(b) > length(a) ? b : a), all[0]);
    const test = document.createElement("div");
    test.className = `${rootRef.current.className} show`;
    test.style.width = `${rootRef.current.offsetWidth}px`;
    test.innerHTML =
      `<div class="dropdown-menu show"><div class="bs-searchbox"><input type="text" class="form-control"></div>` +
      `<div class="bs-actionsbox"><div class="btn-group btn-group-sm btn-block"><button type="button" class="actions-btn bs-select-all btn btn-light">Select All</button><button type="button" class="actions-btn bs-deselect-all btn btn-light">Deselect All</button></div></div>` +
      `<div class="inner show"><ul class="dropdown-menu inner show"><li><a class="dropdown-item"><span class="text"></span></a></li></ul></div></div>`;
    const text = test.querySelector(".text")!;
    text.textContent = widest?.text ?? "";
    if (widest?.subtext) {
      const small = document.createElement("small");
      small.className = "text-muted";
      small.textContent = widest.subtext;
      text.appendChild(small);
    }
    host.appendChild(test);
    const menu = test.firstElementChild as HTMLElement;
    const menuWidth = menu.offsetWidth;
    // The scrollbar counts only as far as it widens the menu (none when min-width governs).
    (menu.querySelector(".inner") as HTMLElement).style.overflowY = "scroll";
    const scrollBarWidth = menu.offsetWidth - menuWidth;
    test.remove();
    setMinWidth(menuWidth + scrollBarWidth);
  }, [open, maxHeight, all, legacyRoot]);

  const toggle = () => {
    if (!open) {
      onShow?.();
      setSearch("");
    }
    setOpen((o) => !o);
  };

  // $('#select').val() lists the picked options in the order of the list, not of the clicks.
  const change = (next: string[]) => onChange(all.filter((o) => next.includes(o.value)).map((o) => o.value));
  const flip = (v: string) => change(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  const changeAll = (select: boolean) => {
    const shown = visibleOptions.map((o) => o.value);
    change(select ? [...value, ...shown] : value.filter((v) => !shown.includes(v)));
  };

  return (
    <div ref={rootRef} className={`dropdown bootstrap-select show-tick form-control custom-select${dropup ? " dropup" : ""}${open ? " show" : ""}`}>
      <select
        id={id}
        multiple
        data-actions-box="true"
        data-selected-text-format={selectedTextFormat === "count" ? "count" : undefined}
        data-live-search="true"
        className="selectpicker form-control show-tick custom-select"
        tabIndex={-98}
        value={value}
        onChange={(e) => onChange(Array.from(e.target.selectedOptions, (o) => o.value))}
      >
        {groups.map((g, gi) => {
          const options = g.options.map((o) => (
            <option key={o.value} value={o.value} data-subtext={o.subtext}>
              {o.text}
            </option>
          ));
          return g.label === null ? (
            options
          ) : (
            <optgroup key={gi} label={g.label}>
              {options}
            </optgroup>
          );
        })}
      </select>
      <button
        ref={buttonRef}
        type="button"
        className={`btn dropdown-toggle btn-light${selected.length === 0 ? " bs-placeholder" : ""}`}
        data-toggle="dropdown"
        role="button"
        data-id={id}
        title={title}
        aria-expanded={open || undefined}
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
                overflow: "hidden",
                minHeight: listMin + 46 + ACTIONS_HEIGHT,
                minWidth: minWidth ?? undefined,
                position: "absolute",
                transform: `translate3d(${position?.x ?? 0}px, ${position?.y ?? 0}px, 0px)`,
                top: 0,
                left: 0,
                willChange: "transform",
              }
            : undefined
        }
        x-placement={open ? (position?.placement ?? (dropup ? "top-start" : "bottom-start")) : undefined}
      >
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
        <div className="bs-actionsbox">
          <div className="btn-group btn-group-sm btn-block">
            <button type="button" className="actions-btn bs-select-all btn btn-light" onClick={() => changeAll(true)}>
              Select All
            </button>
            <button type="button" className="actions-btn bs-deselect-all btn btn-light" onClick={() => changeAll(false)}>
              Deselect All
            </button>
          </div>
        </div>
        <div
          ref={innerRef}
          className="inner show"
          role="listbox"
          id={listId}
          aria-expanded={open}
          tabIndex={-1}
          style={
            open
              ? {
                  maxHeight: maxHeight !== null ? maxHeight - 46 - metrics.padding - ACTIONS_HEIGHT : undefined,
                  overflowY: "auto",
                  minHeight: Math.max(listMin - metrics.padding, 0),
                }
              : undefined
          }
        >
          <ul className="dropdown-menu inner show">
            {visibleGroups.map((g, gi) => {
              const n = groups.indexOf(groups.find((x) => x.label === g.label)!) + 1;
              const grouped = g.label !== null;
              return [
                grouped && gi > 0 && <li key={`d${n}`} className={`dropdown-divider optgroup-${n}div`}></li>,
                grouped && (
                  <li key={`h${n}`} className={`dropdown-header optgroup-${n}`}>
                    <span className="text">{g.label}</span>
                  </li>
                ),
                ...g.options.map((o) => {
                  const isSel = value.includes(o.value);
                  return (
                    <li
                      key={o.value}
                      className={[grouped && `optgroup-${n}`, isSel && "selected"].filter(Boolean).join(" ") || undefined}
                    >
                      <a
                        role="option"
                        className={`${grouped ? "opt " : ""}dropdown-item${isSel ? " selected" : ""}`}
                        aria-disabled="false"
                        tabIndex={0}
                        aria-selected={isSel}
                        onClick={() => flip(o.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            flip(o.value);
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
                }),
              ];
            })}
            {needle && visibleOptions.length === 0 && <li className="no-results">No results matched &quot;{search}&quot;</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
