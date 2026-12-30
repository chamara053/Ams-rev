import type { Metadata } from "next";
import PostWorkOnHoliday from "@/components/attendance/PostWorkOnHoliday";

export const metadata: Metadata = { title: "Post Work on Holiday" };

// Attendance/employeepostworkonholiday
export default function PostWorkOnHolidayPage() {
  return <PostWorkOnHoliday bulk={false} />;
}
