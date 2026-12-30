import type { Metadata } from "next";
import MyTasks from "@/components/process/MyTasks";

export const metadata: Metadata = { title: "My Tasks" };

export default function MyTasksPage() {
  return <MyTasks />;
}
