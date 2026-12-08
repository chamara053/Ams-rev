"use client";
import { useState } from "react";
import { mockUsers } from "@/lib/attendance-mock";
import { DataTable, Field, Modal, btnCyan, btnGreen, btnRed, inputCls } from "./ui";

export type BuilderField = {
  name: string; label: string; type: "date" | "time" | "text" | "textarea" | "select"; options?: string[];
};

export default function ListBuilderModal({ title, fields, withEmployees = false, onClose }: {
  title: string; fields: BuilderField[]; withEmployees?: boolean; onClose: () => void;
}) {
  const empty = Object.fromEntries(fields.map((f) => [f.name, f.options?.[0] ?? ""]));
  const [draft, setDraft] = useState<Record<string, string>>(empty);
  const [items, setItems] = useState<Record<string, string>[]>([]);
  const [employees, setEmployees] = useState<string[]>([]);

  function add() {
    if (fields.some((f) => !draft[f.name]?.trim())) return alert("Fill all fields");
    setItems((p) => [...p, draft]);
    setDraft(empty);
  }
  function submit() {
    if (withEmployees && employees.length === 0) return alert("Select at least one employee");
    if (items.length === 0) return alert("Add at least one entry");
    console.log(title, { employees, items });
    onClose();
  }

  return (
    <Modal title={title} onClose={onClose}
      footer={<><button className={btnGreen} onClick={submit}>Submit</button><button className={btnRed} onClick={onClose}>Cancel</button></>}>
      {withEmployees && (
        <Field label="Employees">
          <select multiple className={`${inputCls} mb-4 h-28`} value={employees}
            onChange={(e) => setEmployees(Array.from(e.target.selectedOptions, (o) => o.value))}>
            {mockUsers.map((u) => <option key={u.USERNAME} value={u.USERNAME}>{u.USERNAME}-{u.CALLING_NAME}</option>)}
          </select>
        </Field>
      )}
      <div className="grid gap-3 md:grid-cols-4">
        {fields.map((f) => (
          <Field key={f.name} label={f.label}>
            {f.type === "textarea" ? (
              <textarea className="h-24 w-full border bg-neutral-100 p-2" value={draft[f.name]} onChange={(e) => setDraft({ ...draft, [f.name]: e.target.value })} />
            ) : f.type === "select" ? (
              <select className={inputCls} value={draft[f.name]} onChange={(e) => setDraft({ ...draft, [f.name]: e.target.value })}>
                {f.options!.map((o) => <option key={o}>{o}</option>)}
              </select>
            ) : (
              <input type={f.type} className={inputCls} value={draft[f.name]} onChange={(e) => setDraft({ ...draft, [f.name]: e.target.value })} />
            )}
          </Field>
        ))}
        <div className="flex items-end"><button className={btnCyan} onClick={add}>Add</button></div>
      </div>
      <div className="mt-4">
        <DataTable headers={[...fields.map((f) => f.label), ""]}>
          {items.map((it, i) => (
            <tr key={i} className="border-b">
              {fields.map((f) => <td key={f.name} className="p-3">{it[f.name]}</td>)}
              <td className="p-3"><button className="text-red-600" onClick={() => setItems(items.filter((_, j) => j !== i))}>Remove</button></td>
            </tr>
          ))}
        </DataTable>
      </div>
    </Modal>
  );
}