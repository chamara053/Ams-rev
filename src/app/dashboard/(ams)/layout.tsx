import type { Metadata } from "next";
import AmsShell from "@/components/layout/AmsShell";
import "@/styles/ams-fonts.css";
import "@/styles/ams-legacy.css";
import "@/styles/font-awesome.css";

export const metadata: Metadata = {
  title: { default: "CEB AMS", template: "%s | CEB AMS" },
  icons: { icon: "/ams/images/fevi.png" },
};

// Signed-in pages rebuilt to the original: the original _Layout frame and stylesheets,
// scoped under .ams-legacy. Pages move into this group as they are rebuilt.
export default function AmsLayout({ children }: { children: React.ReactNode }) {
  return <AmsShell>{children}</AmsShell>;
}
