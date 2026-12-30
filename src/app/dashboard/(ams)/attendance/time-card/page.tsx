import type { Metadata } from "next";
import TimeCard from "@/components/attendance/TimeCard";

export const metadata: Metadata = { title: "Time Card" };

export default function TimeCardPage() {
  return <TimeCard variant="view" />;
}
