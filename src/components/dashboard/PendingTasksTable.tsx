"use client";

import { useMemo, useState } from "react";
import { RotateCcw, ArrowUp } from "lucide-react";
import { PendingTaskItem } from "@/types/pending-tasks";

interface PendingTasksTableProps {
  tasks: PendingTaskItem[];
  totalEntries?: number;
  hasSearched: boolean;
  onViewHistory?: (task: PendingTaskItem) => void;
  onActionTask?: (task: PendingTaskItem) => void;
}

const COLUMNS = [
  "Reference",
  "Request category",
  "Requester",
  "Place of work",
  "Requested on",
  "Assign to",
  "Current status",
];

export default function PendingTasksTable({
  tasks,
  totalEntries,
  hasSearched,
  onViewHistory,
  onActionTask,
}: PendingTasksTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tasks;
    return tasks.filter((item) =>
      Object.values(item).some((val) =>
        String(val ?? "").toLowerCase().includes(q)
      )
    );
  }, [tasks, searchQuery]);

  const effectiveTotal = totalEntries ?? filteredTasks.length;
  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  const paginatedTasks = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTasks.slice(start, start + pageSize);
  }, [filteredTasks, currentPage]);

  const handleCopy = () => {
    const text = filteredTasks
      .map((t) =>
        [
          t.reference,
          t.requestCategory,
          t.requester,
          t.placeOfWork,
          t.requestedOn,
          t.assignTo,
          t.currentStatus,
        ].join("\t")
      )
      .join("\n");
    navigator.clipboard?.writeText(text);
  };

  const handleExportCsv = () => {
    const headers = COLUMNS.join(",");
    const rows = filteredTasks.map((t) =>
      [
        t.reference,
        t.requestCategory,
        t.requester,
        t.placeOfWork,
        t.requestedOn,
        t.assignTo,
        t.currentStatus,
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[headers, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pending-tasks.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mt-3 rounded border border-gray-200 bg-white p-4 shadow-sm">
      {/* Top Bar: Export Buttons + Search */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="rounded border border-gray-300 bg-gray-100 px-3 py-1 text-xs text-gray-800 hover:bg-gray-200"
          >
            Copy
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="rounded border border-gray-300 bg-gray-100 px-3 py-1 text-xs text-gray-800 hover:bg-gray-200"
          >
            CSV
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="rounded border border-gray-300 bg-gray-100 px-3 py-1 text-xs text-gray-800 hover:bg-gray-200"
          >
            Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded border border-gray-300 bg-gray-100 px-3 py-1 text-xs text-gray-800 hover:bg-gray-200"
          >
            PDF
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded border border-gray-300 bg-gray-100 px-3 py-1 text-xs text-gray-800 hover:bg-gray-200"
          >
            Print
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-700">
          <label htmlFor="task-search">Search:</label>
          <input
            id="task-search"
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            className="h-7 w-44 rounded border border-gray-300 px-2 text-xs text-gray-800 focus:border-gray-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-gray-300 bg-white text-gray-900">
              {COLUMNS.map((col) => (
                <th
                  key={col}
                  className="whitespace-nowrap border-r border-gray-200 px-3 py-2.5 font-semibold last:border-r-0"
                >
                  {col}
                </th>
              ))}
              <th className="w-10 border-r border-gray-200 px-2 py-2.5" />
              <th className="w-10 px-2 py-2.5" />
            </tr>
          </thead>

          <tbody>
            {paginatedTasks.length === 0 ? (
              <tr>
                <td
                  colSpan={COLUMNS.length + 2}
                  className="h-12 border-b border-gray-200 px-3 py-2 text-gray-400"
                >
                  {hasSearched
                    ? "No pending tasks found for the selected filter."
                    : "Click View Tasks to load pending tasks."}
                </td>
              </tr>
            ) : (
              paginatedTasks.map((task, idx) => (
                <tr
                  key={task.id}
                  className={`border-b border-gray-200 text-gray-800 ${
                    idx % 2 === 1 ? "bg-gray-50/70" : "bg-white"
                  } hover:bg-gray-100/70`}
                >
                  <td className="whitespace-nowrap border-r border-gray-200 px-3 py-2.5">
                    {task.reference}
                  </td>
                  <td className="whitespace-nowrap border-r border-gray-200 px-3 py-2.5">
                    {task.requestCategory}
                  </td>
                  <td className="whitespace-nowrap border-r border-gray-200 px-3 py-2.5">
                    {task.requesterHref ? (
                      <a
                        href={task.requesterHref}
                        className="text-blue-700 underline hover:text-blue-900"
                      >
                        {task.requester}
                      </a>
                    ) : (
                      task.requester
                    )}
                  </td>
                  <td className="whitespace-nowrap border-r border-gray-200 px-3 py-2.5">
                    {task.placeOfWork}
                  </td>
                  <td className="whitespace-nowrap border-r border-gray-200 px-3 py-2.5">
                    {task.requestedOn}
                  </td>
                  <td className="whitespace-nowrap border-r border-gray-200 px-3 py-2.5">
                    {task.assignToHref ? (
                      <a
                        href={task.assignToHref}
                        className="text-blue-700 underline hover:text-blue-900"
                      >
                        {task.assignTo}
                      </a>
                    ) : (
                      task.assignTo
                    )}
                  </td>
                  <td className="whitespace-nowrap border-r border-gray-200 px-3 py-2.5">
                    {task.currentStatus}
                  </td>
                  <td className="border-r border-gray-200 px-2 py-2 text-center">
                    <button
                      type="button"
                      title="History"
                      onClick={() => onViewHistory?.(task)}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-green-600 text-green-600 hover:bg-green-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </td>
                  <td className="px-2 py-2 text-center">
                    <button
                      type="button"
                      title="Process / Action"
                      onClick={() => onActionTask?.(task)}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-white hover:bg-amber-500"
                    >
                      <ArrowUp className="h-3.5 w-3.5 stroke-[2.5]" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer: Showing entries + Pagination */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-700">
        <div>
          Showing {paginatedTasks.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{" "}
          {(currentPage - 1) * pageSize + paginatedTasks.length} of {effectiveTotal}{" "}
          entries
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-2 py-1 text-gray-600 hover:text-gray-900 disabled:opacity-40"
          >
            Previous
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
            <button
              key={pNum}
              type="button"
              onClick={() => setPage(pNum)}
              className={`h-7 min-w-[28px] rounded border px-2 text-xs ${
                pNum === currentPage
                  ? "border-gray-400 bg-gray-200 font-semibold text-gray-900"
                  : "border-transparent bg-white text-gray-700 hover:border-gray-200"
              }`}
            >
              {pNum}
            </button>
          ))}

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-2 py-1 text-gray-600 hover:text-gray-900 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}