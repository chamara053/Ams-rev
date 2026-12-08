"use client";
import RequestListPage from "@/components/attendance/RequestListPage";
import ListBuilderModal from "@/components/attendance/ListBuilderModal";

export default function Page() {
  return (
    <RequestListPage title="Attendance Correction"
      AddModal={(p) => (
        <ListBuilderModal title="Attendance Correction" {...p}
          fields={[
            { name: "date", label: "Date", type: "date" },
            { name: "dir", label: "IN / OUT", type: "select", options: ["IN", "OUT"] },
            { name: "time", label: "Time", type: "time" },
            { name: "reason", label: "Reason", type: "text" },
          ]} />
      )} />
  );
}