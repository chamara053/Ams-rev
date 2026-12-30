import type { Metadata } from "next";
import TileMenu, { type TileCard } from "@/components/attendance/TileMenu";

export const metadata: Metadata = { title: "Movements" };

const CARDS: TileCard[] = [
  {
    heading: "Individual Movements",
    tiles: [
      { href: "/dashboard/attendance/movements/pre", icon: "fa-edit", label: "Employee Pre Movements" },
      { href: "/dashboard/attendance/movements/post", icon: "fa-user-check", label: "Employee Post Movements" },
    ],
  },
  {
    heading: "Bulk Movements",
    tiles: [
      { href: "/dashboard/attendance/movements/pre-bulk", icon: "fa-edit", label: "Employee Pre Movements Bulk" },
      { href: "/dashboard/attendance/movements/post-bulk", icon: "fa-user-check", label: "Employee Post Movements Bulk" },
    ],
  },
];

// Attendance/movementmanagement
export default function MovementsPage() {
  return <TileMenu cards={CARDS} layout="separate" />;
}
