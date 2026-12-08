"use client";
import { useState } from "react";
import { DataTable, Modal, btnCyan, btnRed, inputCls } from "./ui";

type Col = { key: string; label: string };

export default function LookupModal({ title, columns, rows, actionLabel, onClose }: {
  title: string; columns: Col[]; rows: Record<string, string>[]; actionLabel: string; onClose: () => void;
}) {
  const [from, setFrom] = useState("2026-10-01");
  const [to, setTo] = useState("2026-10-12");
  const [result, setResult] = useState<Record<string, string>[] | null>(null);

  return (
    <Modal title={title} onClose={onClose} footer={<button className={btnRed} onClick={onClose}>Cancel</button>}>
      <div className="mb-4 grid gap-3 md:grid-cols-3">
        <input type="date" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} />
        <input type="date" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} />
        <button className={btnCyan} onClick={() => setResult(rows)}>Submit</button>
      </div>
      <DataTable headers={[...columns.map((c) => c.label), "Action"]}>
        {(result ?? []).map((r) => (
          <tr key={r[columns[0].key]} className="border-b">
            {columns.map((c) => <td key={c.key} className="p-3">{r[c.key]}</td>)}
            <td className="p-3">
              <button className="border border-green-600 px-3 py-1 text-green-700"
                onClick={() => { console.log(actionLabel, r); onClose(); }}>{actionLabel}</button>
            </td>
          </tr>
        ))}
      </DataTable>
    </Modal>
  );
}