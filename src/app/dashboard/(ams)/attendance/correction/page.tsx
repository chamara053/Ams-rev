import { Suspense } from "react";
import AttendanceCorrectionPage from "@/components/attendance/AttendanceCorrectionPage";

export default function Page() {
  return (
    <Suspense>
      <AttendanceCorrectionPage />
    </Suspense>
  );
}
