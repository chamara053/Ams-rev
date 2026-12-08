import type { Metadata } from "next";
import LegacyShell from "@/components/reports/legacy/LegacyShell";
import "@/styles/reports/ams-fonts.css";
import "@/styles/reports/ams-legacy.css";

export const metadata: Metadata = {
  title: "CEB AMS",
  icons: { icon: "/reports/images/fevi.png" },
};

// Report pages use the original AMS frame and stylesheets, scoped under .ams-legacy.
export default function ReportsLayout({ children }: LayoutProps<"/dashboard/reports">) {
  return <LegacyShell>{children}</LegacyShell>;
}
