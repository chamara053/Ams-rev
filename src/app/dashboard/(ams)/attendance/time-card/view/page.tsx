import { Suspense } from "react";
import TimeCardRequestPage from "@/components/attendance/TimeCardRequestPage";

export default function TimeCardViewPage({ searchParams }: PageProps<"/dashboard/attendance/time-card/view">) {
  return (
    <Suspense>
      <TimeCardRequestPage searchParams={searchParams} editable={false} />
    </Suspense>
  );
}
