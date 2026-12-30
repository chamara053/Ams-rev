import type { Metadata } from "next";
import WeeklyTimeCardReport from "@/components/reports/WeeklyTimeCardReport";

export const metadata: Metadata = { title: "Weekly Time Card" };

export default function WeeklyTimeCardPage() {
  return <WeeklyTimeCardReport />;
}
