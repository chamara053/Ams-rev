"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import DatePickerInput from "@/components/dashboard/DatePickerInput";
import { MyTaskFiltersState, SelectOption } from "@/types/my-tasks";

interface MultiSelectDropdownProps {
  options: SelectOption[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  placeholder?: string;
}

function MultiSelectDropdown({
  options,
  selectedIds,
  onChange,
  placeholder = "Nothing selected",
}: MultiSelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.subLabel && opt.subLabel.toLowerCase().includes(q))
    );
  }, [options, search]);

  const labelText = useMemo(() => {
    if (selectedIds.length === 0) return placeholder;
    if (selectedIds.length === 1) {
      return (
        options.find((o) => o.id === selectedIds[0])?.label ?? "1 selected"
      );
    }
    return `${selectedIds.length} items selected`;
  }, [selectedIds, options, placeholder]);

  const toggleOption = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const handleSelectAll = () => {
    const visibleIds = filtered.map((o) => o.id);
    onChange(Array.from(new Set([...selectedIds, ...visibleIds])));
  };

  const handleDeselectAll = () => {
    const visibleSet = new Set(filtered.map((o) => o.id));
    onChange(selectedIds.filter((id) => !visibleSet.has(id)));
  };

  return (
    <div ref={boxRef} className="relative min-w-0 flex-1">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-8 w-full items-center justify-between rounded border border-gray-300 bg-white px-2.5 text-left text-xs text-gray-600 hover:border-gray-400 focus:outline-none"
      >
        <span className="truncate">{labelText}</span>
        <ChevronDown className="ml-1.5 h-3.5 w-3.5 shrink-0 text-gray-500" />
      </button>

      {open && (
        <div className="absolute left-0 top-9 z-30 w-80 rounded border border-gray-300 bg-white shadow-lg">
          <div className="border-b border-gray-200 p-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-7 w-full rounded border border-sky-400 px-2 text-xs text-gray-800 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-1.5 text-xs text-gray-700">
            <button
              type="button"
              onClick={handleSelectAll}
              className="hover:text-[#9e1b24] hover:underline"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={handleDeselectAll}
              className="hover:text-[#9e1b24] hover:underline"
            >
              Deselect All
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto py-1">
            {filtered.map((opt) => {
              const active = selectedIds.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleOption(opt.id)}
                  className={`flex w-full items-baseline gap-1.5 px-3 py-1.5 text-left text-xs transition ${
                    active
                      ? "bg-[#9e1b24]/10 font-medium text-[#9e1b24]"
                      : "text-gray-800 hover:bg-gray-100"
                  }`}
                >
                  <span className="font-medium">{opt.label}</span>
                  {opt.subLabel && (
                    <span className="text-[11px] text-gray-400">
                      {opt.subLabel}
                    </span>
                  )}
                </button>
              );
            })}

            {filtered.length === 0 && (
              <div className="px-3 py-4 text-center text-xs text-gray-400">
                No matching options
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface MyTasksFilterProps {
  filters: MyTaskFiltersState;
  onChangeFilters: (next: MyTaskFiltersState) => void;
  onViewTasks: () => void;
  employeeOptions: SelectOption[];
  categoryOptions: SelectOption[];
  statusOptions: SelectOption[];
  loading?: boolean;
}

export default function MyTasksFilter({
  filters,
  onChangeFilters,
  onViewTasks,
  employeeOptions,
  categoryOptions,
  statusOptions,
  loading = false,
}: MyTasksFilterProps) {
  return (
    <div className="rounded border border-gray-200 bg-white px-4 py-3 shadow-sm">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        <MultiSelectDropdown
          options={employeeOptions}
          selectedIds={filters.employeeIds}
          onChange={(employeeIds) =>
            onChangeFilters({ ...filters, employeeIds })
          }
        />

        <MultiSelectDropdown
          options={categoryOptions}
          selectedIds={filters.categoryIds}
          onChange={(categoryIds) =>
            onChangeFilters({ ...filters, categoryIds })
          }
        />

        <DatePickerInput
          value={filters.startDate}
          onChange={(startDate) => onChangeFilters({ ...filters, startDate })}
          placeholder="Start"
          ariaLabel="Start date"
        />

        <DatePickerInput
          value={filters.endDate}
          onChange={(endDate) => onChangeFilters({ ...filters, endDate })}
          placeholder="End"
          ariaLabel="End date"
        />

        <MultiSelectDropdown
          options={statusOptions}
          selectedIds={filters.statusIds}
          onChange={(statusIds) => onChangeFilters({ ...filters, statusIds })}
        />
      </div>

      <div className="mt-2.5">
        <button
          type="button"
          onClick={onViewTasks}
          disabled={loading}
          className="h-8 w-36 rounded border border-[#9e1b24]/60 bg-white text-xs font-medium text-[#9e1b24] transition hover:bg-[#9e1b24] hover:text-white disabled:opacity-50"
        >
          {loading ? "Loading..." : "View Tasks"}
        </button>
      </div>
    </div>
  );
}