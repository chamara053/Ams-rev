import type { Metadata } from "next";
import TileMenu, { type TileCard } from "@/components/attendance/TileMenu";

export const metadata: Metadata = { title: "Work on Holiday" };

const CARDS: TileCard[] = [
  {
    heading: "Individual Work on Holiday Management",
    tiles: [
      { href: "/dashboard/attendance/work-on-holiday/pre", icon: "fa-edit", label: "Employee Pre Work on Holiday" },
      { href: "/dashboard/attendance/work-on-holiday/post", icon: "fa-user-check", label: "Employee Post Work on Holiday" },
    ],
  },
  {
    heading: "Bulk Work on Holiday Management",
    tiles: [
      { href: "/dashboard/attendance/work-on-holiday/pre-bulk", icon: "fa-edit", label: "Employee Pre Work on Holiday Bulk" },
      { href: "/dashboard/attendance/work-on-holiday/post-bulk", icon: "fa-user-check", label: "Employee Post Work on Holiday Bulk" },
    ],
  },
];

// Attendance/workonholidaymanagement
export default function WorkOnHolidayPage() {
  return <TileMenu cards={CARDS} layout="shared" />;
}
