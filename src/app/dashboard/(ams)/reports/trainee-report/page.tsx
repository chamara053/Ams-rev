import type { Metadata } from "next";
import TraineeReport from "@/components/reports/TraineeReport";

export const metadata: Metadata = { title: "Trainee Report" };

export default function TraineeReportPage() {
  return <TraineeReport />;
}
