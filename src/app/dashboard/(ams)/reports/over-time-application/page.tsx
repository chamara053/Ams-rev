import type { Metadata } from "next";
import OverTimeApplicationReport from "@/components/reports/OverTimeApplicationReport";

export const metadata: Metadata = { title: "Over Time Application" };

export default function OverTimeApplicationPage() {
  return <OverTimeApplicationReport />;
}
