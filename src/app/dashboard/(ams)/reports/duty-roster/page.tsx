import type { Metadata } from "next";
import DutyRosterReport from "@/components/reports/DutyRosterReport";

export const metadata: Metadata = { title: "Duty Roster" };

export default function DutyRosterPage() {
  return <DutyRosterReport />;
}
