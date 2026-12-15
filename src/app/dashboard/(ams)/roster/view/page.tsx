import { Suspense } from "react";
import RosterViewPage from "@/components/roster/RosterViewPage";

export default function RosterViewRoute({ searchParams }: PageProps<"/dashboard/roster/view">) {
  return (
    <Suspense>
      <RosterViewPage searchParams={searchParams} />
    </Suspense>
  );
}
