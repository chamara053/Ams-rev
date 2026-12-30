import type { Metadata } from "next";
import Leaves from "@/components/attendance/Leaves";

export const metadata: Metadata = { title: "Leaves" };

export default function LeavesPage() {
  return <Leaves />;
}
