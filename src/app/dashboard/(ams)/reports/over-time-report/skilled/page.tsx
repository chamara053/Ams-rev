import type { Metadata } from "next";
import SkilledOverTimeReport from "@/components/reports/SkilledOverTimeReport";

export const metadata: Metadata = { title: "Over Time Report - Skilled" };

export default function SkilledOverTimeReportPage() {
  return <SkilledOverTimeReport />;
}
