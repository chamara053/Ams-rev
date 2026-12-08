"use client";
import { useState, type ComponentType } from "react";
import { mockRows, mockUsers, type RequestRow } from "@/lib/attendance-mock";
import { Card, DataTable, btnCyan, btnGreen, inputCls } from "./ui";

export default function RequestListPage({ title, AddModal, multiEmployee = false }: {
  title: string;
  AddModal: ComponentType<{ onClose: () => void }>;
  multiEmployee?: boolean;
}) {
  const [employee, setEmployee] = useState(multiEmployee ? "" : "41837");
  const [start, setStart] = useState("2026-10-01");
  const [end, setEnd] = useState("2026-10-12");
  const [rows, setRows] = useState<RequestRow[]>([]);
  const [open, setOpen] = useState(false);

  // Later: call the real endpoint here (Process/PendingSelfTasksRequested)
  const viewData = () => setRows(mockRows);

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4">
      <Card>
        <h1 className="mb-4 border-b pb-2 text-xl font-medium uppercase">{title}</h1>
        <div className="grid gap-3 md:grid-cols-5">
          <select value={employee} onChange={(e) => setEmployee(e.target.value)} className={inputCls}>
            {multiEmployee && <option value="">Nothing selected</option>}
            {mockUsers.map((u) => <option key={u.USERNAME} value={u.USERNAME}>{u.USERNAME}-{u.CALLING_NAME}</option>)}
          </select>
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={inputCls} />
          <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className={inputCls} />
          <button onClick={viewData} className={btnGreen}>View Data</button>
          <button onClick={() => setOpen(true)} className={btnCyan}>Add New</button>
        </div>
      </Card>

      <Card>
        <DataTable headers={["Reference", "Request category", "Requester", "Requested on", "Assign to", "Current status"]}>
          {rows.length === 0 ? (
            <tr><td colSpan={6} className="p-4 text-center">No data available in table</td></tr>
          ) : rows.map((r) => (
            <tr key={r.REFERENCE_NUMBER} className="border-b">
              <td className="p-3">{r.REFERENCE_NUMBER}</td><td className="p-3">{r.REQUEST_TYPE}</td>
              <td className="p-3">{r.REQUESTER_F}</td><td className="p-3">{r.CREATED_DTM}</td>
              <td className="p-3">{r.ASSIGNER_F}</td><td className="p-3">{r.STATUS}</td>
            </tr>
          ))}
        </DataTable>
      </Card>

      {open && <AddModal onClose={() => setOpen(false)} />}
    </div>
  );
}