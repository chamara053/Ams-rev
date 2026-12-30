import type { Metadata } from "next";
import { Suspense } from "react";
import PreWorkOnHolidayPage from "@/components/attendance/PreWorkOnHolidayPage";

export const metadata: Metadata = { title: "Pre Work on Holiday" };

export default function Page() {
  return (
    <Suspense>
      <PreWorkOnHolidayPage />
    </Suspense>
  );
}
