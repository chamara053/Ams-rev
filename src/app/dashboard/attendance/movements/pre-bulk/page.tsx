"use client";
import RequestListPage from "@/components/attendance/RequestListPage";
import MovementRegisterModal from "@/components/attendance/MovementRegisterModal";

export default function Page() {
  return <RequestListPage title="Movement Register Bulk" multiEmployee AddModal={(p) => <MovementRegisterModal bulk {...p} />} />;
}