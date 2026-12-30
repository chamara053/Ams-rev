import type { Metadata } from "next";
import TimeCardStatusReport from "@/components/reports/TimeCardStatusReport";

export const metadata: Metadata = { title: "Time Card Status" };

export default function TimeCardStatusPage() {
  return <TimeCardStatusReport />;
}
