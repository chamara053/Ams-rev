import type { Metadata } from "next";
import PostMovements from "@/components/attendance/PostMovements";

export const metadata: Metadata = { title: "Post Movements" };

// Attendance/employeemovementsclosure
export default function PostMovementsPage() {
  return <PostMovements bulk={false} />;
}
