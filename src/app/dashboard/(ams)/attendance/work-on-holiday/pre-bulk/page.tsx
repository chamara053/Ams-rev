import type { Metadata } from "next";
import PreWorkOnHoliday from "@/components/attendance/PreWorkOnHoliday";

export const metadata: Metadata = { title: "Pre Work on Holiday Bulk" };

// Attendance/employeepreworkonholidaybulk
export default function PreWorkOnHolidayBulkPage() {
  return <PreWorkOnHoliday bulk />;
}
