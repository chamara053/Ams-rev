import type { Metadata } from "next";
import Link from "next/link";
import StatusPage, { STATUS_BUTTON } from "@/components/layout/StatusPage";

export const metadata: Metadata = { title: "Page not found | CEB AMS" };

export default function NotFound() {
  return (
    <StatusPage title="Page not found" text="The page you opened does not exist.">
      <Link href="/dashboard" style={STATUS_BUTTON}>
        Go to AMS
      </Link>
    </StatusPage>
  );
}
