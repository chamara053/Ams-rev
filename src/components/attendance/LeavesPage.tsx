"use client";
import { useState } from "react";
import { leaveBalances, leaveTable, mockUsers } from "@/lib/attendance-mock";
import { Card, DataTable, Field, Modal, btnCyan, btnGreen, btnRed, inputCls } from "./ui";

function ApplyLeaveModal({ onClose }: { onClose: () => void }) {
  const [f, setF] = useState({ category: "", duration: "", from: "2026-10-12", to: "2026-10-12",
    fromTime: "", toTime: "", reason: "", cover: "", remarks: "" });
  const [eligible, setEligible] = useState(false);
  const set = (k: string, v: string) => { setF((p) => ({ ...p, [k]: v })); setEligible(false); };

  return (
    <Modal title="Apply leave" onClose={onClose}
      footer={<>
        <button className={btnCyan} onClick={() => (f.category && f.duration ? setEligible(true) : alert("Select category and duration"))}>Check Eligibility</button>
        <button className={btnGreen} disabled={!eligible} onClick={() => { console.log("Leave", f); onClose(); }}>Submit</button>
        <button className={btnRed} onClick={onClose}>Cancel</button>
      </>}>
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Leave category">
          <select className={inputCls} value={f.category} onChange={(e) => set("category", e.target.value)}>
            <option value="">Nothing selected</option>
            {leaveBalances.map((l) => <option key={l.type}>{l.type}</option>)}
          </select>
        </Field>
        <Field label="Leave duration">
          <select className={inputCls} value={f.duration} onChange={(e) => set("duration", e.target.value)}>
            <option value="">Nothing selected</option>
            <option>Full day</option><option>Half day</option><option>Short leave</option>
          </select>
        </Field>
        <div />
        <Field label="From date"><input type="date" className={inputCls} value={f.from} onChange={(e) => set("from", e.target.value)} /></Field>
        <Field label="To date"><input type="date" className={inputCls} value={f.to} onChange={(e) => set("to", e.target.value)} /></Field>
        <Field label="From time"><input type="time" className={inputCls} value={f.fromTime} onChange={(e) => set("fromTime", e.target.value)} /></Field>
        <Field label="To time"><input type="time" className={inputCls} value={f.toTime} onChange={(e) => set("toTime", e.target.value)} /></Field>
        <Field label="Leave Reason"><input className={inputCls} value={f.reason} onChange={(e) => set("reason", e.target.value)} /></Field>
        <Field label="Covering up (if available)">
          <select className={inputCls} value={f.cover} onChange={(e) => set("cover", e.target.value)}>
            <option value="">Nothing selected</option>
            {mockUsers.map((u) => <option key={u.USERNAME}>{u.USERNAME}-{u.CALLING_NAME}</option>)}
          </select>
        </Field>
        <Field label="Supporting document (if required)"><input type="file" /></Field>
        <Field label="Remarks"><textarea className="h-24 w-full border bg-neutral-100 p-2" value={f.remarks} onChange={(e) => set("remarks", e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

export default function LeavesPage() {
  const [employee, setEmployee] = useState("41837");
  const [start, setStart] = useState("2026-10-01");
  const [end, setEnd] = useState("2026-10-12");
  const [showBalance, setShowBalance] = useState(false);
  const [open, setOpen] = useState(false);

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4">
      <Card>
        <h1 className="mb-4 border-b pb-2 text-xl font-medium">LEAVE MANAGEMENT</h1>
        <div className="grid gap-3 md:grid-cols-5">
          <select className={inputCls} value={employee} onChange={(e) => setEmployee(e.target.value)}>
            {mockUsers.map((u) => <option key={u.USERNAME} value={u.USERNAME}>{u.USERNAME}-{u.CALLING_NAME}</option>)}
          </select>
          <input type="date" className={inputCls} value={start} onChange={(e) => setStart(e.target.value)} />
          <input type="date" className={inputCls} value={end} onChange={(e) => setEnd(e.target.value)} />
          <button className={btnGreen} onClick={() => setShowBalance(true)}>View balance</button>
          <button className={btnCyan} onClick={() => setOpen(true)}>Add leave</button>
        </div>

        {showBalance && (
          <div className="mt-4 grid gap-4 md:grid-cols-4">
            {leaveBalances.map((l) => {
              const remaining = l.total - l.used;
              const pct = l.total ? (remaining / l.total) * 100 : 0;
              return (
                <div key={l.type} className="border-b-2 border-[#6f0f12] p-3 text-center shadow">
                  <div className="font-medium">{l.type}</div>
                  <div className="my-2 h-3 bg-neutral-200"><div className="h-3 bg-green-600" style={{ width: `${pct}%` }} /></div>
                  <div className="text-green-700">{l.total ? `${remaining} of ${l.total} ${l.label}` : "0 leaves taken"}</div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card>
        <DataTable headers={["Reference", "Request category", "Requester", "Requested on", "Assign to", "Current status"]}>
          <tr><td colSpan={6} className="p-4 text-center">No data available in table</td></tr>
        </DataTable>
      </Card>

      {showBalance && (
        <Card>
          <DataTable headers={["Employee Number", "Duration / Period", "Leave Type", "Eligible Amount", "Utilized Amount", "Remaining Amount"]}>
            {leaveTable.map((r) => (
              <tr key={r.type} className="border-b">
                <td className="p-3">{employee}</td>
                <td className="p-3">{start.replace(/-/g, "/")} - {end.replace(/-/g, "/")}</td>
                <td className="p-3">{r.type}</td><td className="p-3">{r.eligible}</td>
                <td className="p-3">0</td><td className="p-3">{r.eligible}</td>
              </tr>
            ))}
          </DataTable>
        </Card>
      )}
      {open && <ApplyLeaveModal onClose={() => setOpen(false)} />}
    </div>
  );
}