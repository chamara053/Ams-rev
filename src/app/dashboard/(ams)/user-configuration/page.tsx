import type { Metadata } from "next";
import EditUsers from "@/components/configuration/EditUsers";

export const metadata: Metadata = { title: "Edit Users" };

export default function EditUsersPage() {
  return <EditUsers />;
}
