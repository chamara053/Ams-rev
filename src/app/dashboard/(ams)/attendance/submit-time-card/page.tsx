import type { Metadata } from "next";
import TimeCard from "@/components/attendance/TimeCard";

export const metadata: Metadata = { title: "Submit Time Card" };

export default function SubmitTimeCardPage() {
  return <TimeCard variant="submit" />;
}
