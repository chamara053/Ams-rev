"use client";
import RequestListPage from "@/components/attendance/RequestListPage";
import ListBuilderModal from "@/components/attendance/ListBuilderModal";

export default function Page() {
  return (
    <RequestListPage title="Pre Work on Holiday Bulk" multiEmployee
      AddModal={(p) => (
        <ListBuilderModal title="Pre Work On Holiday" withEmployees {...p}
          fields={[{ name: "date", label: "Date", type: "date" }, { name: "job", label: "Job", type: "textarea" }]} />
      )} />
  );
}