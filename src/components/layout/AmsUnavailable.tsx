"use client";

import MessageCard from "@/components/layout/MessageCard";
import { FAILURE_MESSAGES, type AmsFailure } from "@/services/ams/failures";

/** Shown instead of a page AMS could not deliver. The user stays signed in. */
export default function AmsUnavailable({ failure }: { failure: AmsFailure }) {
  const { title, text } = FAILURE_MESSAGES[failure];
  return (
    <MessageCard title={title} text={text}>
      <button type="button" className="btn btn-danger" onClick={() => window.location.reload()}>
        Try again
      </button>{" "}
      {/* A plain link, so Next.js never prefetches the sign-out. */}
      <a className="btn btn-secondary" href="/api/auth/logout">
        Sign in again
      </a>
    </MessageCard>
  );
}
