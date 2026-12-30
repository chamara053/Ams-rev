import type { Metadata } from "next";
import NvqOverTimeReport from "@/components/reports/NvqOverTimeReport";

export const metadata: Metadata = { title: "Over Time Report - NVQ" };

export default function NvqOverTimeReportPage() {
  return <NvqOverTimeReport />;
}
