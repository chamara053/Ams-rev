import type { Metadata } from "next";
import CasualOverTimeReport from "@/components/reports/CasualOverTimeReport";

export const metadata: Metadata = { title: "Over Time Report - Casual" };

export default function CasualOverTimeReportPage() {
  return <CasualOverTimeReport />;
}
