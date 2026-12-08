"use client";
import RequestListPage from "@/components/attendance/RequestListPage";
import LookupModal from "@/components/attendance/LookupModal";
import { mockMovements } from "@/lib/attendance-mock";

const rows = mockMovements.map((m) => ({ ...m }));

export default function Page() {
  return (
    <RequestListPage title="Movement Closure Bulk" multiEmployee
      AddModal={(p) => (
        <LookupModal title="Movement Closure" actionLabel="Close" rows={rows} {...p}
          columns={[
            { key: "ref", label: "Movement Reference" }, { key: "departure", label: "Departure Date" },
            { key: "ret", label: "Return Date" }, { key: "destination", label: "Destination" },
            { key: "reason", label: "Reason" },
          ]} />
      )} />
  );
}