import type { Metadata } from "next";
import OverTimeReport from "@/components/reports/OverTimeReport";

export const metadata: Metadata = { title: "Over Time Report" };

export default function OverTimeReportPage() {
  return <OverTimeReport />;
}
