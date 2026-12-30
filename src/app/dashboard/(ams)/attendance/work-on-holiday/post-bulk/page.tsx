import type { Metadata } from "next";
import PostWorkOnHoliday from "@/components/attendance/PostWorkOnHoliday";

export const metadata: Metadata = { title: "Post Work on Holiday Bulk" };

// Attendance/employeepostworkonholidaybulk
export default function PostWorkOnHolidayBulkPage() {
  return <PostWorkOnHoliday bulk />;
}
