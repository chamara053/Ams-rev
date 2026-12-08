"use client";
import { useMemo, useState } from "react";
import { mockUsers } from "@/lib/attendance-mock";
import { Card, btnCyan, btnGreen, inputCls } from "./ui";

const CATEGORIES = ["N/A", "Breakdown", "CR", "SMC", "RE", "SYA", "Standby Duty", "Bill Distribution", "Others"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const TODAY = "2026-10-12";

function buildDays(month: string) {
  const [y, m] = month.split("-").map(Number);
  return Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => {
    const iso = `${y}-${String(m).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
    return { iso, label: iso.replace(/-/g, "/"), dow: new Date(y, m - 1, i + 1).getDay() };
  });
}

const LEGEND = [
  ["#f87168", "Not Swiped"], ["#bde3ea", "Saturday"], ["#f4c6cf", "Sunday"],
  ["#fdeab9", "Holiday"], ["#cfc479", "Leave"], ["#fbb9a2", "Late In/Out"],
];

export default function TimeCardPage() {
  const [employee, setEmployee] = useState("41837");
  const [month, setMonth] = useState("2026-10");
  const [loaded, setLoaded] = useState(false);
  const [period, setPeriod] = useState("");
  const [category, setCategory] = useState<Record<string, string>>({});
  const [job, setJob] = useState<Record<string, string>>({});

  const days = useMemo(() => buildDays(month), [month]);
  const unswiped = (d: { iso: string; dow: number }) => d.dow !== 0 && d.dow !== 6 && d.iso < TODAY;
  const incomplete = loaded && days.some(unswiped);
  const lastDay = days.length;
  const user = mockUsers.find((u) => u.USERNAME === employee)!;
  const rowBg = (dow: number) => (dow === 6 ? "#bde3ea" : dow === 0 ? "#f4c6cf" : undefined);

  return (
    <div className="mx-auto max-w-7xl space-y-4 p-4">
      <Card>
        <div className="grid gap-3 md:grid-cols-6">
          <select className={inputCls} value={employee} onChange={(e) => setEmployee(e.target.value)}>
            {mockUsers.map((u) => <option key={u.USERNAME} value={u.USERNAME}>{u.USERNAME}-{u.CALLING_NAME}</option>)}
          </select>
          <input type="month" className={inputCls} value={month} onChange={(e) => { setMonth(e.target.value); setLoaded(false); }} />
          <button className={btnGreen} onClick={() => setLoaded(true)}>View Attendance</button>
          <select className={inputCls} value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="">Nothing selected</option>
            <option value="1">{month.replace("-", "/")}/01 to /15 - Not Submitted</option>
            <option value="2">{month.replace("-", "/")}/16 to /{lastDay} - Not Submitted</option>
          </select>
          <button className="h-11 border border-yellow-500 px-6 text-yellow-600 disabled:opacity-40" disabled={!loaded || !period || incomplete}>Submit TimeCard</button>
          <button className={btnCyan} disabled={!loaded}>Save for Later</button>
        </div>
        {incomplete && <p className="mt-2 text-sm text-red-600">Timecard is not completed.</p>}
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                {["Date", "Day", "Category", "Job No", "IN Time", "Out Time", "Hours", "Leave Applied", "Shift", ""].map((h) => (
                  <th key={h} className="border-r p-2">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loaded && days.map((d) => (
                <tr key={d.iso} className="border-b" style={{ background: rowBg(d.dow) }}>
                  <td className="bg-[#f1d56b] p-2">{d.label}</td>
                  <td className="p-2">{DAYS[d.dow]}</td>
                  <td className="p-2">
                    <select className="w-full border bg-white" value={category[d.iso] ?? "N/A"} onChange={(e) => setCategory({ ...category, [d.iso]: e.target.value })}>
                      {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </td>
                  <td className="p-2"><input className="w-full border bg-white" value={job[d.iso] ?? ""} onChange={(e) => setJob({ ...job, [d.iso]: e.target.value })} /></td>
                  <td className="p-2" style={{ background: unswiped(d) ? "#f87168" : undefined }} />
                  <td className="p-2" style={{ background: unswiped(d) ? "#f87168" : undefined }} />
                  <td className="p-2" /><td className="p-2" /><td className="p-2" />
                  <td className="p-2 text-orange-500" title="Raise a correction">✎</td>
                </tr>
              ))}
              {!loaded && <tr><td colSpan={10} className="p-4 text-center">Select an employee and click View Attendance</td></tr>}
            </tbody>
          </table>
        </Card>

        <div className="space-y-4">
          <Card><div className="text-center text-2xl font-medium">08:30 AM - 04:15 PM</div><div className="text-center text-xs text-neutral-500">2024/01/01 to now</div></Card>
          <Card>
            <div className="mx-auto mb-4 h-24 w-24 rounded-full bg-neutral-300" />
            <dl className="space-y-2 text-sm">
              <div className="flex"><dt className="w-28">PF No :</dt><dd className="font-bold">{user.USERNAME}</dd></div>
              <div className="flex"><dt className="w-28">Name :</dt><dd className="font-bold">{user.CALLING_NAME}</dd></div>
              <div className="flex"><dt className="w-28">Designation :</dt><dd className="font-bold">{user.DESIGNATION}</dd></div>
              <div className="flex"><dt className="w-28">Location :</dt><dd className="font-bold">AEE (Narammala)</dd></div>
            </dl>
          </Card>
        </div>
      </div>

      <Card>
        <div className="flex flex-wrap gap-6">
          {LEGEND.map(([c, t]) => (
            <div key={t} className="flex items-center gap-2"><span className="h-6 w-12" style={{ background: c }} />{t}</div>
          ))}
        </div>
      </Card>
    </div>
  );
}