"use client";

import { useEffect } from "react";
import StatusPage, { STATUS_BUTTON } from "@/components/layout/StatusPage";

// For the login and registration pages; the signed-in pages have their own inside the frame.
export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <StatusPage title="Something went wrong" text="This page could not be shown. Please try again.">
      <button type="button" style={STATUS_BUTTON} onClick={() => retry()}>
        Try again
      </button>
    </StatusPage>
  );
}
