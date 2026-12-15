import { Suspense } from "react";
import PreWorkOnHolidayPage from "@/components/attendance/PreWorkOnHolidayPage";

export default function Page() {
  return (
    <Suspense>
      <PreWorkOnHolidayPage />
    </Suspense>
  );
}
