import type { Metadata } from "next";
import EditProfile from "@/components/configuration/EditProfile";

export const metadata: Metadata = { title: "Edit Profile" };

export default function EditProfilePage() {
  return <EditProfile />;
}
