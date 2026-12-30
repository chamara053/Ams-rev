import type { Metadata } from "next";
import { Suspense } from "react";
import PreMovementsPage from "@/components/attendance/PreMovementsPage";

export const metadata: Metadata = { title: "Pre Movements" };

export default function Page() {
  return (
    <Suspense>
      <PreMovementsPage bulk={false} />
    </Suspense>
  );
}
