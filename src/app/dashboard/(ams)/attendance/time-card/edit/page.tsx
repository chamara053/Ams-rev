import { Suspense } from "react";
import TimeCardRequestPage from "@/components/attendance/TimeCardRequestPage";

export default function TimeCardEditPage({ searchParams }: PageProps<"/dashboard/attendance/time-card/edit">) {
  return (
    <Suspense>
      <TimeCardRequestPage searchParams={searchParams} editable={true} />
    </Suspense>
  );
}
