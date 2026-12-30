import type { Metadata } from "next";
import PostMovements from "@/components/attendance/PostMovements";

export const metadata: Metadata = { title: "Post Movements Bulk" };

// Attendance/employeemovementsclosurebulk
export default function PostMovementsBulkPage() {
  return <PostMovements bulk />;
}
