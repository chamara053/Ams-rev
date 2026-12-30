"use client";

import { useEffect } from "react";
import MessageCard from "@/components/layout/MessageCard";

// A fault in one of our pages. Failures of AMS itself are handled before they get here.
export default function AmsError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <MessageCard title="Something went wrong" text="This page could not be shown. Please try again.">
      <button type="button" className="btn btn-danger" onClick={() => retry()}>
        Try again
      </button>{" "}
      {/* A full page load, so nothing of the failed page is kept. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className="btn btn-secondary" href="/dashboard">
        Go to Dashboard
      </a>
    </MessageCard>
  );
}
