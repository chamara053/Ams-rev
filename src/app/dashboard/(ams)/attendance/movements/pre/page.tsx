import { Suspense } from "react";
import PreMovementsPage from "@/components/attendance/PreMovementsPage";

export default function Page() {
  return (
    <Suspense>
      <PreMovementsPage bulk={false} />
    </Suspense>
  );
}
