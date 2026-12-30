import type { Metadata } from "next";
import PendingTasks from "@/components/process/PendingTasks";

export const metadata: Metadata = { title: "Pending Tasks" };

export default function PendingTaskPage() {
  return <PendingTasks />;
}
