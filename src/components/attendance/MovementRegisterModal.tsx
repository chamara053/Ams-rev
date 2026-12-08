"use client";
import { useState } from "react";
import { mockUsers } from "@/lib/attendance-mock";
import { Field, Modal, btnGreen, btnRed, inputCls } from "./ui";

export default function MovementRegisterModal({ onClose, bulk = false }: { onClose: () => void; bulk?: boolean }) {
  const [f, setF] = useState({
    employees: [] as string[], type: "Quick", depDate: "2026-10-12", depTime: "",
    destination: "", reason: "", retDate: "2026-10-12", retTime: "",
  });
  const set = (k: string, v: string | string[]) => setF((p) => ({ ...p, [k]: v }));

  function submit() {
    if (bulk && f.employees.length === 0) return alert("Select at least one employee");
    if (!f.depTime || !f.retTime || !f.destination.trim() || !f.reason.trim()) return alert("Fill all fields");
    console.log("Movement request", f);
    onClose();
  }

  return (
    <Modal title="Movement Register" onClose={onClose}
      footer={<><button className={btnGreen} onClick={submit}>Submit</button><button className={btnRed} onClick={onClose}>Cancel</button></>}>
      <div className="grid gap-4 md:grid-cols-2">
        {bulk ? (
          <Field label="Employees">
            <select multiple className={`${inputCls} h-28`} value={f.employees}
              onChange={(e) => set("employees", Array.from(e.target.selectedOptions, (o) => o.value))}>
              {mockUsers.map((u) => <option key={u.USERNAME} value={u.USERNAME}>{u.USERNAME}-{u.CALLING_NAME}</option>)}
            </select>
          </Field>
        ) : (
          <Field label="Service No"><input className={inputCls} value="41837" readOnly /></Field>
        )}
        <Field label="Movement Type">
          <select className={inputCls} value={f.type} onChange={(e) => set("type", e.target.value)}>
            <option>Quick</option>
          </select>
        </Field>
        <Field label="Departure Date"><input type="date" className={inputCls} value={f.depDate} onChange={(e) => set("depDate", e.target.value)} /></Field>
        <Field label="Departure Time"><input type="time" className={inputCls} value={f.depTime} onChange={(e) => set("depTime", e.target.value)} /></Field>
        <Field label="Destination"><input className={inputCls} value={f.destination} onChange={(e) => set("destination", e.target.value)} /></Field>
        <Field label="Reason To Go"><input className={inputCls} value={f.reason} onChange={(e) => set("reason", e.target.value)} /></Field>
        <Field label="Return Date"><input type="date" className={inputCls} value={f.retDate} onChange={(e) => set("retDate", e.target.value)} /></Field>
        <Field label="Return Time"><input type="time" className={inputCls} value={f.retTime} onChange={(e) => set("retTime", e.target.value)} /></Field>
      </div>
    </Modal>
  );
}