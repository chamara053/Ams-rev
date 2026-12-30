import type { Metadata } from "next";
import BackLink from "@/components/layout/BackLink";
import LegacyRuntime from "@/components/legacy/LegacyRuntime";
import "@/styles/ams-fonts.css";
import "@/styles/ams-legacy.css";

export const metadata: Metadata = {
  title: "Register | CEB AMS",
  icons: { icon: "/ams/images/fevi.png" },
};

// The original registration page has no header or footer, only the shared styles and loaders.
export default function RegisterLayout({ children }: LayoutProps<"/register">) {
  return (
    <LegacyRuntime>
      {/* The original also loads its time picker stylesheet here, which pulls in Google's Roboto
          400/500. Declared after the local copy, those faces are the ones this page is drawn with. */}
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Roboto:400,500&display=swap" />
      <BackLink />
      {children}
    </LegacyRuntime>
  );
}
