"use client";

import { useMemo, useState } from "react";
import {
  FileText,
  SquarePen,
  UserCog,
  Trash2,
  KeyRound,
} from "lucide-react";
import { SystemUserItem } from "@/types/user-configuration";

interface UsersTableProps {
  users: SystemUserItem[];
  hasViewed: boolean;
  onViewDetails?: (user: SystemUserItem) => void;
  onEditUser?: (user: SystemUserItem) => void;
  onManageRole?: (user: SystemUserItem) => void;
  onDeleteUser?: (user: SystemUserItem) => void;
  onResetPassword?: (user: SystemUserItem) => void;
}

const COLUMNS = [
  "Username",
  "Calling name",
  "Designation",
  "Work Location",
  "Employee Type",
];

export default function UsersTable({
  users,
  hasViewed,
  onViewDetails,
  onEditUser,
  onManageRole,
  onDeleteUser,
  onResetPassword,
}: UsersTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      [
        u.username,
        u.callingName,
        u.designation,
        u.workLocation,
        u.employeeType,
      ].some((val) => val.toLowerCase().includes(q))
    );
  }, [users, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage]);

  const handleCopy = () => {
    const text = filteredUsers
      .map((u) =>
        [
          u.username,
          u.callingName,
          u.designation,
          u.workLocation,
          u.employeeType,
        ].join("\t")
      )
      .join("\n");
    navigator.clipboard?.writeText(text);
  };

  const handleExportCsv = () => {
    const headers = COLUMNS.join(",");
    const rows = filteredUsers.map((u) =>
      [
        u.username,
        u.callingName,
        u.designation,
        u.workLocation,
        u.employeeType,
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
    a.download = "users-list.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mt-3 rounded border border-gray-200 bg-white p-4 shadow-sm">
      {/* Top Toolbar: Export Buttons + Search */}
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
          <label htmlFor="user-search">Search:</label>
          <input
            id="user-search"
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
            <tr className="border-b-2 border-[#7a161d] bg-white text-gray-900">
              {COLUMNS.map((col) => (
                <th
                  key={col}
                  className="whitespace-nowrap border-r border-gray-200 px-3 py-2.5 font-semibold last:border-r-0"
                >
                  {col}
                </th>
              ))}
              <th className="w-9 border-r border-gray-200 px-2 py-2.5" />
              <th className="w-9 border-r border-gray-200 px-2 py-2.5" />
              <th className="w-9 border-r border-gray-200 px-2 py-2.5" />
              <th className="w-9 border-r border-gray-200 px-2 py-2.5" />
              <th className="w-9 px-2 py-2.5" />
            </tr>
          </thead>

          <tbody>
            {paginatedUsers.length === 0 ? (
              <tr>
                <td
                  colSpan={COLUMNS.length + 5}
                  className="h-12 border-b border-gray-200 px-3 py-2 text-gray-400"
                >
                  {hasViewed ? "No users found." : ""}
                </td>
              </tr>
            ) : (
              paginatedUsers.map((user, idx) => (
                <tr
                  key={user.id}
                  className={`border-b border-gray-200 text-gray-800 ${
                    idx % 2 === 1 ? "bg-gray-50/70" : "bg-white"
                  } hover:bg-gray-100/70`}
                >
                  <td className="whitespace-nowrap border-r border-gray-200 px-3 py-2.5">
                    {user.username}
                  </td>
                  <td className="whitespace-nowrap border-r border-gray-200 px-3 py-2.5">
                    {user.callingName}
                  </td>
                  <td className="whitespace-nowrap border-r border-gray-200 px-3 py-2.5">
                    {user.designation}
                  </td>
                  <td className="whitespace-nowrap border-r border-gray-200 px-3 py-2.5">
                    {user.workLocation}
                  </td>
                  <td className="whitespace-nowrap border-r border-gray-200 px-3 py-2.5">
                    {user.employeeType}
                  </td>

                  <td className="border-r border-gray-200 px-1.5 py-2 text-center">
                    <button
                      type="button"
                      title="Details"
                      onClick={() => onViewDetails?.(user)}
                      className="inline-flex items-center justify-center text-blue-600 hover:text-blue-800"
                    >
                      <FileText className="h-4 w-4" />
                    </button>
                  </td>

                  <td className="border-r border-gray-200 px-1.5 py-2 text-center">
                    <button
                      type="button"
                      title="Edit User"
                      onClick={() => onEditUser?.(user)}
                      className="inline-flex items-center justify-center text-red-500 hover:text-red-700"
                    >
                      <SquarePen className="h-4 w-4" />
                    </button>
                  </td>

                  <td className="border-r border-gray-200 px-1.5 py-2 text-center">
                    <button
                      type="button"
                      title="Permissions"
                      onClick={() => onManageRole?.(user)}
                      className="inline-flex items-center justify-center text-amber-500 hover:text-amber-600"
                    >
                      <UserCog className="h-4 w-4" />
                    </button>
                  </td>

                  <td className="border-r border-gray-200 px-1.5 py-2 text-center">
                    <button
                      type="button"
                      title="Delete User"
                      onClick={() => onDeleteUser?.(user)}
                      className="inline-flex items-center justify-center text-red-600 hover:text-red-800"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>

                  <td className="px-1.5 py-2 text-center">
                    <button
                      type="button"
                      title="Reset Password"
                      onClick={() => onResetPassword?.(user)}
                      className="inline-flex items-center justify-center text-purple-800 hover:text-purple-950"
                    >
                      <KeyRound className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer: Showing entries + Pagination */}
      {hasViewed && filteredUsers.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-700">
          <div>
            Showing {(currentPage - 1) * pageSize + 1} to{" "}
            {(currentPage - 1) * pageSize + paginatedUsers.length} of{" "}
            {filteredUsers.length} entries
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
      )}
    </div>
  );
}