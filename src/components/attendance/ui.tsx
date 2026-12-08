"use client";
import type { ReactNode } from "react";

export const inputCls = "h-11 w-full border border-neutral-200 bg-neutral-100 px-3";
export const btnGreen = "h-11 border border-green-600 px-8 text-green-700 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-40";
export const btnCyan = "h-11 border border-cyan-600 px-8 text-cyan-700 hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-40";
export const btnRed = "h-11 border border-red-500 px-6 text-red-600 hover:bg-red-50";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`border-b-2 border-[#6f0f12] bg-white p-5 shadow ${className}`}>{children}</section>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm">{label}</span>
      {children}
    </label>
  );
}

export function Modal({ title, onClose, children, footer }: {
  title: string; onClose: () => void; children: ReactNode; footer?: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col bg-white shadow-xl">
        <div className="flex items-center justify-between bg-[#800000] px-5 py-3 text-lg font-bold text-white">
          {title}
          <button onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
        <div className="flex justify-end gap-2 border-t p-3">{footer}</div>
      </div>
    </div>
  );
}

export function DataTable({ headers, children }: { headers: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border text-left">
        <thead>
          <tr className="border-b">{headers.map((h) => <th key={h} className="border-r p-3">{h}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}