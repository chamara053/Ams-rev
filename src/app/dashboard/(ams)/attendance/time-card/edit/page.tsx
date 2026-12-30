import type { Metadata } from "next";
import { Suspense } from "react";
import TimeCardRequestPage from "@/components/attendance/TimeCardRequestPage";

export const metadata: Metadata = { title: "Time Card Review" };

export default function TimeCardEditPage({ searchParams }: PageProps<"/dashboard/attendance/time-card/edit">) {
  return (
    <Suspense>
      <TimeCardRequestPage searchParams={searchParams} editable={true} />
    </Suspense>
  );
}
