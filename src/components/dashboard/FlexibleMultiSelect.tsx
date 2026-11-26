"use client";

import { ChevronDown, Check } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FlexibleOption } from "@/types/flexible";

interface FlexibleMultiSelectProps {
  options: FlexibleOption[];
  value: string[];
  placeholder: string;
  onChange: (value: string[]) => void;
  single?: boolean;
}

export default function FlexibleMultiSelect({
  options,
  value,
  placeholder,
  onChange,
  single = false,
}: FlexibleMultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query
      ? options.filter((option) => option.label.toLowerCase().includes(query))
      : options;
  }, [options, search]);

  const label =
    value.length === 0
      ? placeholder
      : value
          .map((id) => options.find((option) => option.id === id)?.label)
          .filter(Boolean)
          .join(", ");

  function toggle(option: FlexibleOption) {
    if (single) {
      onChange([option.id]);
      setOpen(false);
      return;
    }
    onChange(
      value.includes(option.id)
        ? value.filter((id) => id !== option.id)
        : [...value, option.id],
    );
  }

  return (
    <div ref={wrapperRef} className="relative min-w-0 flex-1">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex h-10 w-full items-center justify-between bg-gray-50 px-3 text-left text-sm text-gray-800"
        aria-expanded={open}
      >
        <span className="truncate">{label}</span>
        <ChevronDown size={14} className="shrink-0 text-gray-700" />
      </button>

      {open && (
        <div className="absolute left-0 top-11 z-50 w-full min-w-[260px] rounded border border-gray-300 bg-white shadow-xl">
          <div className="p-2">
            <input
              autoFocus
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search..."
              className="h-9 w-full rounded border border-blue-300 px-2 text-sm outline-none focus:ring-2 focus:ring-blue-200"
              aria-label={`Search ${placeholder}`}
            />
          </div>
          {!single && (
            <div className="flex justify-between border-y border-gray-100 px-3 py-2 text-sm">
              <button type="button" onClick={() => onChange(filteredOptions.map((option) => option.id))} className="hover:text-blue-600">
                Select All
              </button>
              <button type="button" onClick={() => onChange([])} className="hover:text-blue-600">
                Deselect All
              </button>
            </div>
          )}
          <div className="max-h-72 overflow-y-auto py-1">
            {filteredOptions.map((option) => {
              const selected = value.includes(option.id);
              return (
                <button
                  type="button"
                  key={option.id}
                  onClick={() => toggle(option)}
                  className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm ${
                    selected ? "bg-blue-600 font-medium text-white" : "text-gray-800 hover:bg-gray-100"
                  }`}
                >
                  <span>{option.label}</span>
                  {selected && <Check size={16} />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
