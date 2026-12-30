import type { Metadata } from "next";
import ChangePassword from "@/components/configuration/ChangePassword";

export const metadata: Metadata = { title: "Change Password" };

export default function ChangePasswordPage() {
  return <ChangePassword />;
}
