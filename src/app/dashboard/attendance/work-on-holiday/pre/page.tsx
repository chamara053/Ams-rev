"use client";
import RequestListPage from "@/components/attendance/RequestListPage";
import ListBuilderModal from "@/components/attendance/ListBuilderModal";

export default function Page() {
  return (
    <RequestListPage title="Pre Work on Holiday" multiEmployee
      AddModal={(p) => (
        <ListBuilderModal title="Work On Holiday" {...p}
          fields={[{ name: "date", label: "Date", type: "date" }, { name: "job", label: "Tasks / Job", type: "textarea" }]} />
      )} />
  );
}