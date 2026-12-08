"use client";
import RequestListPage from "@/components/attendance/RequestListPage";
import LookupModal from "@/components/attendance/LookupModal";
import { mockHolidays } from "@/lib/attendance-mock";

const rows = mockHolidays.map((h) => ({ ...h }));

export default function Page() {
  return (
    <RequestListPage title="Work on Holiday Progress" multiEmployee
      AddModal={(p) => (
        <LookupModal title="Work On Holiday Progress" actionLabel="Report" rows={rows} {...p}
          columns={[{ key: "ref", label: "Reference Number" }, { key: "date", label: "Date" }, { key: "tasks", label: "Tasks" }]} />
      )} />
  );
}