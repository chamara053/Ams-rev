<<<<<<< HEAD
import Navbar from "@/components/dashboard/Navbar";

export default function EditProfilePage() {
  return (
    <div className="dashboard-shell">
      <Navbar />

      <main className="flex min-h-[calc(100vh-74px)] flex-col justify-between pt-2">
        <div className="space-y-3">
          <section className="rounded border border-gray-200 border-b-2 border-b-[#7a161d] bg-white shadow-sm">
            <header className="border-b border-gray-200 px-7 py-3">
              <h1 className="text-xl font-semibold text-gray-800">
                Edit my profile
              </h1>
            </header>

            <div className="flex flex-wrap items-center gap-3 px-7 py-2 pb-6">
              <select
                defaultValue=""
                aria-label="Profile category"
                className="h-10 w-full rounded border border-gray-200 bg-gray-50 px-3 text-base text-gray-600 focus:border-[#7a161d] focus:outline-none sm:w-[25%]"
              >
                <option value="">Nothing selected</option>
                <option value="Personal Details">Personal Details</option>
                <option value="Work Location">Work Location</option>
                <option value="Designation">Designation</option>
              </select>

              <input
                type="date"
                defaultValue="2026-12-01"
                aria-label="Start date"
                className="h-10 w-full min-w-[180px] rounded border border-gray-300 bg-gray-100 px-3 text-base text-gray-700 focus:border-[#7a161d] focus:bg-white focus:outline-none sm:w-[16.5%]"
              />
              <input
                type="date"
                defaultValue="2026-12-03"
                aria-label="End date"
                className="h-10 w-full min-w-[180px] rounded border border-gray-300 bg-gray-100 px-3 text-base text-gray-700 focus:border-[#7a161d] focus:bg-white focus:outline-none sm:w-[16.5%]"
              />

              <button
                type="button"
                className="h-10 w-full min-w-[180px] rounded border border-green-500 bg-white px-3 text-base text-green-600 transition hover:bg-green-50 focus:outline-none focus:ring-2 focus:ring-green-300 sm:w-[16.5%]"
              >
                View Profile
              </button>
              <button
                type="button"
                className="h-10 w-full min-w-[180px] rounded border border-sky-500 bg-white px-3 text-base text-sky-600 transition hover:bg-sky-50 focus:outline-none focus:ring-2 focus:ring-sky-300 sm:w-[16.5%]"
              >
                Edit Profile
              </button>
            </div>
          </section>

          <section className="overflow-x-auto rounded border border-gray-200 border-b-2 border-b-[#7a161d] bg-white px-4 py-4 shadow-sm sm:px-7">
            <table className="w-full min-w-[1000px] table-fixed border-collapse text-left text-base">
              <colgroup>
                <col className="w-[13.2%]" />
                <col className="w-[20.5%]" />
                <col className="w-[13.2%]" />
                <col className="w-[16.7%]" />
                <col className="w-[12.4%]" />
                <col className="w-[17.2%]" />
                <col className="w-[3.4%]" />
                <col className="w-[3.4%]" />
              </colgroup>
              <thead>
                <tr className="text-gray-900">
                  <th scope="col" className="border border-gray-300 px-3 py-3 font-semibold">
                    Reference
                  </th>
                  <th scope="col" className="border border-gray-300 px-3 py-3 font-semibold">
                    Request category
                  </th>
                  <th scope="col" className="border border-gray-300 px-3 py-3 font-semibold">
                    Requester
                  </th>
                  <th scope="col" className="border border-gray-300 px-3 py-3 font-semibold">
                    Requested on
                  </th>
                  <th scope="col" className="border border-gray-300 px-3 py-3 font-semibold">
                    Assign to
                  </th>
                  <th scope="col" className="border border-gray-300 px-3 py-3 font-semibold">
                    Current status
                  </th>
                  <th scope="col" aria-label="First action" className="border border-gray-300 px-2 py-3" />
                  <th scope="col" aria-label="Second action" className="border border-gray-300 px-2 py-3" />
                </tr>
              </thead>
              <tbody />
            </table>
          </section>
        </div>

        <footer className="bg-gray-200 px-4 py-3 text-center text-base font-semibold text-[#7a161d]">
          Powered by Sri Lanka Telecom
        </footer>
      </main>
=======
"use client";

import { useMemo, useState } from "react";
import Navbar from "@/components/dashboard/Navbar";
import DatePickerInput from "@/components/dashboard/DatePickerInput";
import EditProfileModal from "@/components/dashboard/EditProfile";
import FlexibleMultiSelect from "@/components/dashboard/FlexibleMultiSelect";
import type { FlexibleOption } from "@/types/flexible";

interface ProfileRequest {
  reference: string;
  category: string;
  requester: string;
  requestedOn: string;
  assignedTo: string;
  status: string;
}

const PROFILE_STATUS_OPTIONS: FlexibleOption[] = [
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "pending-approval", label: "Pending Approval" },
  { id: "pending-recommendation", label: "Pending Recommendation" },
];

const TABLE_HEADERS = [
  "Reference",
  "Request category",
  "Requester",
  "Requested on",
  "Assign to",
  "Current status",
  "",
  "",
];

const PROFILE_REQUESTS: ProfileRequest[] = [];

function downloadFile(content: string, fileName: string, contentType: string) {
  const file = new Blob([content], { type: contentType });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

export default function EditProfilePage() {
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [startDate, setStartDate] = useState("2026/11/01");
  const [endDate, setEndDate] = useState("2026/11/30");
  const [appliedFilters, setAppliedFilters] = useState<{
    categoryIds: string[];
    startDate: string;
    endDate: string;
  } | null>(null);
  const [search, setSearch] = useState("");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [exportMessage, setExportMessage] = useState("");

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();
    return PROFILE_REQUESTS.filter((request) => {
      const matchesSearch =
        !query ||
        Object.values(request).some((value) =>
          value.toLowerCase().includes(query)
        );
      const matchesCategory =
        !appliedFilters?.categoryIds.length ||
        appliedFilters.categoryIds.includes(
          request.status.toLowerCase().replaceAll(" ", "-")
        );
      const requestedOn = request.requestedOn.replaceAll("-", "/");
      const matchesStart =
        !appliedFilters?.startDate ||
        requestedOn >= appliedFilters.startDate;
      const matchesEnd =
        !appliedFilters?.endDate || requestedOn <= appliedFilters.endDate;
      return matchesSearch && matchesCategory && matchesStart && matchesEnd;
    });
  }, [appliedFilters, search]);

  function viewProfileHistory() {
    setAppliedFilters({ categoryIds, startDate, endDate });
  }

  function exportCsv() {
    const rows = [
      TABLE_HEADERS.slice(0, 6),
      ...filteredRequests.map((request) => [
        request.reference,
        request.category,
        request.requester,
        request.requestedOn,
        request.assignedTo,
        request.status,
      ]),
    ];
    downloadFile(
      rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n"),
      "profile-request-history.csv",
      "text/csv;charset=utf-8"
    );
    setExportMessage("CSV export downloaded.");
  }

  function exportExcel() {
    const rows = [
      TABLE_HEADERS.slice(0, 6),
      ...filteredRequests.map((request) => [
        request.reference,
        request.category,
        request.requester,
        request.requestedOn,
        request.assignedTo,
        request.status,
      ]),
    ];
    const table = `<table>${rows
      .map(
        (row) =>
          `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`
      )
      .join("")}</table>`;
    downloadFile(
      table,
      "profile-request-history.xls",
      "application/vnd.ms-excel"
    );
    setExportMessage("Excel export downloaded.");
  }

  async function copyTable() {
    try {
      const content = [
        TABLE_HEADERS.slice(0, 6).join("\t"),
        ...filteredRequests.map((request) =>
          [
            request.reference,
            request.category,
            request.requester,
            request.requestedOn,
            request.assignedTo,
            request.status,
          ].join("\t")
        ),
      ].join("\n");
      await navigator.clipboard.writeText(content);
      setExportMessage("Table copied to clipboard.");
    } catch {
      setExportMessage("Unable to copy the table. Check clipboard permissions.");
    }
  }

  return (
    <div className="dashboard-shell flex min-h-screen flex-col">
      <Navbar />

      <main className="relative z-10 flex flex-1 flex-col gap-3 p-3">
        <section className="rounded border border-gray-200 border-b-2 border-b-[#7a161d] bg-white px-4 py-3 shadow-sm">
          <h1 className="border-b border-gray-200 pb-2 text-base font-semibold text-gray-800">
            Edit my profile
          </h1>
          <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2 lg:grid-cols-5">
            <FlexibleMultiSelect
              options={PROFILE_STATUS_OPTIONS}
              value={categoryIds}
              onChange={setCategoryIds}
              placeholder="Nothing selected"
            />
            <DatePickerInput
              value={startDate}
              onChange={setStartDate}
              ariaLabel="Start date"
            />
            <DatePickerInput
              value={endDate}
              onChange={setEndDate}
              ariaLabel="End date"
            />
            <button
              type="button"
              onClick={viewProfileHistory}
              className="h-10 border border-emerald-500 bg-white px-3 text-sm text-emerald-700 transition hover:bg-emerald-50"
            >
              View Profile
            </button>
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              className="h-10 border border-sky-400 bg-white px-3 text-sm text-sky-600 transition hover:bg-sky-50"
            >
              Edit Profile
            </button>
          </div>
        </section>

        <section
          aria-label="Profile request history"
          className="rounded border border-gray-200 border-b-2 border-b-[#7a161d] bg-white p-3 shadow-sm"
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={copyTable}
                className="border border-gray-300 px-3 py-2 text-sm text-gray-800 hover:bg-gray-50"
              >
                Copy
              </button>
              <button
                type="button"
                onClick={exportCsv}
                className="border border-gray-300 px-3 py-2 text-sm text-gray-800 hover:bg-gray-50"
              >
                CSV
              </button>
              <button
                type="button"
                onClick={exportExcel}
                className="border border-gray-300 px-3 py-2 text-sm text-gray-800 hover:bg-gray-50"
              >
                Excel
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="border border-gray-300 px-3 py-2 text-sm text-gray-800 hover:bg-gray-50"
              >
                PDF
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="border border-gray-300 px-3 py-2 text-sm text-gray-800 hover:bg-gray-50"
              >
                Print
              </button>
            </div>

            <label className="flex items-center gap-2 text-sm text-gray-800">
              Search:
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-9 w-52 rounded border border-gray-300 px-2 text-sm outline-none focus:border-sky-400"
              />
            </label>
          </div>

          {exportMessage && (
            <p role="status" className="mb-2 text-xs text-gray-600">
              {exportMessage}
            </p>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left text-sm">
              <thead>
                <tr className="text-gray-900">
                  {TABLE_HEADERS.map((header, index) => (
                    <th
                      key={header || `action-${index}`}
                      scope="col"
                      aria-label={header || `Action ${index - 5}`}
                      className={`border border-gray-400 border-b-2 border-b-[#7a161d] px-3 py-3 font-semibold ${
                        header ? "" : "w-[4.5%]"
                      }`}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredRequests.length ? (
                  filteredRequests.map((request) => (
                    <tr key={request.reference} className="text-gray-800">
                      <td className="border border-gray-300 px-3 py-2">{request.reference}</td>
                      <td className="border border-gray-300 px-3 py-2">{request.category}</td>
                      <td className="border border-gray-300 px-3 py-2">{request.requester}</td>
                      <td className="border border-gray-300 px-3 py-2">{request.requestedOn}</td>
                      <td className="border border-gray-300 px-3 py-2">{request.assignedTo}</td>
                      <td className="border border-gray-300 px-3 py-2">{request.status}</td>
                      <td className="border border-gray-300 px-3 py-2" />
                      <td className="border border-gray-300 px-3 py-2" />
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={8}
                      className="border border-gray-400 px-3 py-3 text-center text-gray-800"
                    >
                      No data available in table
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 text-sm text-gray-700">
            <p>
              Showing {filteredRequests.length ? 1 : 0} to{" "}
              {filteredRequests.length} of {filteredRequests.length} entries
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled
                className="px-3 py-1 text-gray-500 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                type="button"
                disabled
                className="px-3 py-1 text-gray-500 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 bg-gray-200 px-4 py-3 text-center text-sm text-[#7a161d]">
        Powered by <span className="font-semibold">Sri Lanka Telecom</span>
      </footer>

      {isEditModalOpen && (
        <EditProfileModal onClose={() => setIsEditModalOpen(false)} />
      )}
>>>>>>> 54cea05d9ac4b0367a6a58cd5d8ce156b352dad9
    </div>
  );
}
