import type { Metadata } from "next";
import { Suspense } from "react";
import RosterViewPage from "@/components/roster/RosterViewPage";

export const metadata: Metadata = { title: "Roster Review" };

export default function RosterViewRoute({ searchParams }: PageProps<"/dashboard/roster/view">) {
  return (
    <Suspense>
      <RosterViewPage searchParams={searchParams} />
    </Suspense>
  );
}
