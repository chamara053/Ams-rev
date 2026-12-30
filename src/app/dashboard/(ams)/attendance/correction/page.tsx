import type { Metadata } from "next";
import { Suspense } from "react";
import AttendanceCorrectionPage from "@/components/attendance/AttendanceCorrectionPage";

export const metadata: Metadata = { title: "Attendance Correction" };

export default function Page() {
  return (
    <Suspense>
      <AttendanceCorrectionPage />
    </Suspense>
  );
}
