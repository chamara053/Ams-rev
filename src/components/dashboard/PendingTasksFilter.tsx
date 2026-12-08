"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, CheckSquare, Square } from "lucide-react";
import {
  ApprovalGroup,
  REQUEST_CATEGORY_OPTIONS,
  RequestCategoryOption,
} from "@/types/pending-tasks";

interface PendingTasksFilterProps {
  selectedIds: string[];
  onChangeSelectedIds: (ids: string[]) => void;
  onViewTasks: () => void;
  onBulkApproval?: () => void;
  canBulkApprove?: boolean;
  loading?: boolean;
}

const APPROVAL_GROUPS: ApprovalGroup[] = ["Bulk Approval", "Single Approval"];

export default function PendingTasksFilter({
  selectedIds,
  onChangeSelectedIds,
  onViewTasks,
  loading = false,
}: PendingTasksFilterProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Closing the dropdown always clears the search text
  const closeDropdown = () => {
    setOpen(false);
    setSearch("");
  };

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setSearch("");
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        setSearch("");
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (open) {
      searchInputRef.current?.focus();
    }
  }, [open]);

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return REQUEST_CATEGORY_OPTIONS;
    return REQUEST_CATEGORY_OPTIONS.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.group.toLowerCase().includes(q)
    );
  }, [search]);

  const groupedOptions = useMemo(() => {
    const groups: Record<ApprovalGroup, RequestCategoryOption[]> = {
      "Bulk Approval": [],
      "Single Approval": [],
    };
    for (const item of filteredOptions) {
      groups[item.group].push(item);
    }
    return groups;
  }, [filteredOptions]);

  const summaryLabel = useMemo(() => {
    if (selectedIds.length === 0) return "Nothing selected";
    if (selectedIds.length === 1) {
      return (
        REQUEST_CATEGORY_OPTIONS.find((o) => o.id === selectedIds[0])?.label ??
        "1 selected"
      );
    }
    return `${selectedIds.length} items selected`;
  }, [selectedIds]);

  const toggleItem = (id: string) => {
    if (selectedIds.includes(id)) {
      onChangeSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      onChangeSelectedIds([...selectedIds, id]);
    }
  };

  const handleSelectAll = () => {
    if (!search.trim()) {
      onChangeSelectedIds(REQUEST_CATEGORY_OPTIONS.map((o) => o.id));
      return;
    }
    const visibleIds = filteredOptions.map((o) => o.id);
    onChangeSelectedIds(Array.from(new Set([...selectedIds, ...visibleIds])));
  };

  const handleDeselectAll = () => {
    if (!search.trim()) {
      onChangeSelectedIds([]);
      return;
    }
    const visibleSet = new Set(filteredOptions.map((o) => o.id));
    onChangeSelectedIds(selectedIds.filter((id) => !visibleSet.has(id)));
  };

  const allVisibleSelected =
    filteredOptions.length > 0 &&
    filteredOptions.every((opt) => selectedIds.includes(opt.id));

  return (
    <div className="rounded border border-gray-200 bg-white px-4 py-3 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        {/* Dropdown + Quick Toggle */}
        <div ref={containerRef} className="relative flex items-center">
          <button
            type="button"
            aria-expanded={open}
            aria-haspopup="listbox"
            onClick={() => (open ? closeDropdown() : setOpen(true))}
            className="flex h-8 w-56 items-center justify-between rounded-l border border-gray-300 bg-white px-3 text-left text-xs text-gray-700 hover:border-gray-400 focus:outline-none"
          >
            <span className="truncate">{summaryLabel}</span>
            <ChevronDown
              className={`ml-2 h-3.5 w-3.5 shrink-0 text-gray-500 transition-transform ${
                open ? "rotate-180" : ""
              }`}
            />
          </button>

          <button
            type="button"
            title={allVisibleSelected ? "Deselect visible" : "Select all visible"}
            aria-label={
              allVisibleSelected ? "Deselect visible" : "Select all visible"
            }
            onClick={allVisibleSelected ? handleDeselectAll : handleSelectAll}
            className="flex h-8 w-8 items-center justify-center rounded-r border-y border-r border-sky-400 bg-white text-sky-600 hover:bg-sky-50 focus:outline-none"
          >
            {allVisibleSelected ? (
              <CheckSquare className="h-4 w-4 fill-sky-500 text-white" />
            ) : (
              <Square className="h-4 w-4 text-sky-500" />
            )}
          </button>

          {open && (
            <div
              role="listbox"
              aria-multiselectable="true"
              className="absolute left-0 top-9 z-30 w-72 rounded border border-gray-300 bg-white shadow-lg"
            >
              {/* Search Input */}
              <div className="border-b border-gray-200 p-2">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search..."
                  aria-label="Search request categories"
                  className="h-7 w-full rounded border border-sky-400 px-2 text-xs text-gray-800 focus:border-sky-500 focus:outline-none"
                />
              </div>

              {/* Select All / Deselect All */}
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

              {/* Grouped Options */}
              <div className="max-h-72 overflow-y-auto py-1">
                {APPROVAL_GROUPS.map((groupName) => {
                  const items = groupedOptions[groupName];
                  if (items.length === 0) return null;

                  return (
                    <div key={groupName} className="mb-1">
                      <div className="px-3 py-1 text-[11px] font-medium text-gray-400">
                        {groupName}
                      </div>
                      {items.map((item) => {
                        const checked = selectedIds.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="option"
                            aria-selected={checked}
                            onClick={() => toggleItem(item.id)}
                            className={`flex w-full items-center justify-between px-5 py-1.5 text-left text-xs transition ${
                              checked
                                ? "bg-[#9e1b24]/10 font-medium text-[#9e1b24]"
                                : "text-gray-700 hover:bg-gray-100"
                            }`}
                          >
                            <span>{item.label}</span>
                            {checked && (
                              <span className="text-[11px] font-semibold">
                                ✓
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}

                {filteredOptions.length === 0 && (
                  <div className="px-4 py-4 text-center text-xs text-gray-400">
                    No matching request categories
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* View Tasks Button */}
        <button
          type="button"
          onClick={() => {
            closeDropdown();
            onViewTasks();
          }}
          disabled={loading}
          className="h-8 rounded border border-[#8e161e] bg-[#b8252f] px-6 text-xs font-medium text-white shadow-sm transition hover:bg-[#9e1b24] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Loading..." : "View Tasks"}
        </button>
      </div>
    </div>
  );
}