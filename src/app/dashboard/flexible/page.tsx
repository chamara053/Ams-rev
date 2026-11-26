"use client";

import { useMemo, useState } from "react";
import Navbar from "@/components/dashboard/Navbar";
import FlexibleMultiSelect from "@/components/dashboard/FlexibleMultiSelect";
import { ArrowUpCircle } from "lucide-react";
import {
  FLEXIBLE_DESIGNATION_OPTIONS,
  FLEXIBLE_EMPLOYEE_OPTIONS,
  FLEXIBLE_GRADE_OPTIONS,
  type FlexibleRow,
} from "@/types/flexible";

const COLUMNS = [
  "Employee",
  "In Time",
  "Out Time",
  "Flexible Days For Month",
  "Flexible Threshold",
  "Lunch Period",
  "Short Leaves For Month",
  "HalfDays For Month",
  "Valid From",
  "Valid To",
];

export default function FlexiblePage() {
  const [grade, setGrade] = useState(["executive"]);
  const [designation, setDesignation] = useState(["electrical-engineer"]);
  const [employees, setEmployees] = useState(["41825"]);
  const [rows, setRows] = useState<FlexibleRow[]>([]);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState("10");

  function viewData() {
    setRows(
      FLEXIBLE_EMPLOYEE_OPTIONS.filter((employee) => employees.includes(employee.id)).map(
        (employee) => ({
          id: employee.id,
          employee: employee.label,
          inTime: "08:30:00",
          outTime: "16:15:00",
          flexibleDays: "22",
          flexibleThreshold: "30",
          lunchPeriod: "30",
          shortLeaves: "2",
          halfDays: "2",
          validFrom: "2017-01-01",
          validTo: "",
        }),
      ),
    );
    setMessage("");
  }

  function updateData() {
    setMessage("Flexible configuration updated successfully.");
  }

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query
      ? rows.filter((row) => row.employee.toLowerCase().includes(query))
      : rows;
  }, [rows, search]);

  return (
    <div className="dashboard-shell">
      <Navbar />
      <main className="w-full min-w-0 px-2 pb-10">
        <section className="w-full rounded border border-gray-300 border-b-2 border-b-[#7d1416] bg-white/95 p-5 shadow-md">
          <h1 className="mb-3 border-b border-gray-200 pb-2 text-[21px] font-semibold text-[#1d2a40]">
            FLEXIBLE CONFIGURATION
          </h1>
          <div className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-[minmax(220px,1fr)_minmax(220px,1fr)_minmax(220px,1fr)_240px]">
            <FlexibleMultiSelect
              options={FLEXIBLE_GRADE_OPTIONS}
              value={grade}
              onChange={setGrade}
              placeholder="Nothing selected"
              single
            />
            <FlexibleMultiSelect
              options={FLEXIBLE_DESIGNATION_OPTIONS}
              value={designation}
              onChange={setDesignation}
              placeholder="Nothing selected"
              single
            />
            <FlexibleMultiSelect
              options={FLEXIBLE_EMPLOYEE_OPTIONS}
              value={employees}
              onChange={setEmployees}
              placeholder="Nothing selected"
            />
            <button
              type="button"
              onClick={viewData}
              className={`h-10 border border-green-500 px-3 text-sm transition ${
                rows.length > 0
                  ? "bg-green-600 font-medium text-white hover:bg-green-700"
                  : "bg-white text-green-600 hover:bg-green-50"
              }`}
            >
              View Data
            </button>
          </div>
          <button type="button" onClick={updateData} className="mt-3 h-10 w-full max-w-[250px] border border-sky-300 bg-white text-sm text-sky-400 hover:bg-sky-50">
            Update Data
          </button>
          {message && <p role="status" className="mt-2 text-sm text-green-700">{message}</p>}
        </section>

        <section className="mt-3 min-w-0 rounded border border-gray-300 border-b-2 border-b-[#7d1416] bg-white/95 p-5 shadow-md">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-4 text-sm text-gray-700">
            <label className="flex items-center gap-1">
              Show
              <select
                value={pageSize}
                onChange={(event) => setPageSize(event.target.value)}
                className="h-9 rounded border border-gray-300 bg-white px-2"
                aria-label="Rows per page"
              >
                <option value="10">10</option>
                <option value="25">25</option>
                <option value="50">50</option>
              </select>
              entries
            </label>
            <label className="flex items-center gap-2">
              Search:
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-9 w-56 rounded border border-gray-300 px-2 outline-none focus:border-gray-500"
                aria-label="Search flexible employees"
              />
            </label>
          </div>

          <div className="w-full max-w-full overflow-x-auto">
          <table className="w-full min-w-[1120px] table-fixed border-collapse text-left text-xs">
            <thead>
              <tr>
                <th className="w-10 border border-gray-300 px-2 py-3">
                  <input type="checkbox" aria-label="Select all flexible employees" />
                </th>
                {COLUMNS.map((column) => (
                  <th key={column} className="border border-gray-300 px-2 py-3 font-semibold">
                    {column}
                  </th>
                ))}
                <th className="w-10 border border-gray-300 px-2 py-3" />
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row) => (
                <tr key={row.id} className="text-gray-700">
                  <td className="border border-gray-200 px-2 py-2"><input type="checkbox" aria-label={`Select ${row.employee}`} /></td>
                  {COLUMNS.map((column) => {
                    const key = {
                      Employee: "employee",
                      "In Time": "inTime",
                      "Out Time": "outTime",
                      "Flexible Days For Month": "flexibleDays",
                      "Flexible Threshold": "flexibleThreshold",
                      "Lunch Period": "lunchPeriod",
                      "Short Leaves For Month": "shortLeaves",
                      "HalfDays For Month": "halfDays",
                      "Valid From": "validFrom",
                      "Valid To": "validTo",
                    }[column] as keyof FlexibleRow;
                    return <td key={column} className="break-words border border-gray-200 px-2 py-2">{row[key]}</td>;
                  })}
                  <td className="border border-gray-200 px-3 py-2 text-center">
                    <button
                      type="button"
                      title={`Update ${row.employee}`}
                      onClick={updateData}
                      className="text-orange-500 hover:text-orange-600"
                    >
                      <ArrowUpCircle size={21} fill="currentColor" className="text-orange-500" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-600">
            <span>
              Showing {filteredRows.length > 0 ? 1 : 0} to{" "}
              {filteredRows.length} of {filteredRows.length} entries
            </span>
            <div className="flex items-center gap-4">
              <button type="button" disabled className="disabled:opacity-50">
                Previous
              </button>
              <button type="button" className="h-9 min-w-10 rounded border border-gray-300 bg-gray-100 px-3">
                1
              </button>
              <button type="button" disabled className="disabled:opacity-50">
                Next
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
