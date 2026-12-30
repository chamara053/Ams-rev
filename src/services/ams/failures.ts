// Shared by the gateway and the pages: the ways a request can fail before AMS gives a usable
// answer, and what the user is told. An answer from AMS with isSuccess false is not one of these:
// the pages show its own message, as the original does.
import type { AmsResult } from "@/types/ams";

export type AmsFailure =
  /** Our server could not connect to AMS. */
  | "unreachable"
  /** AMS did not answer within the time limit. */
  | "timeout"
  /** AMS answered with a server error. The user is still signed in. */
  | "error"
  /** The browser could not reach our own server. */
  | "offline";

export const FAILURE_MESSAGES: Record<AmsFailure, { title: string; text: string }> = {
  unreachable: {
    title: "AMS cannot be reached",
    text: "The AMS server could not be reached. Please try again in a few minutes.",
  },
  timeout: {
    title: "AMS is not responding",
    text: "The AMS server took too long to answer. Please try again in a few minutes.",
  },
  error: {
    title: "AMS error",
    text: "The AMS server reported an error and could not complete the request. Please try again.",
  },
  offline: {
    title: "No connection",
    text: "The request could not be sent. Please check your network connection and try again.",
  },
};

/** Added when a save fails this way: the request may have reached AMS before the failure. */
const SAVE_UNCERTAIN = " It is not known whether your changes were saved. Please check before submitting again.";

/** Thrown by amsPost when no usable answer came back. */
export class AmsRequestError extends Error {
  readonly title: string;

  constructor(failure: AmsFailure, isSave: boolean) {
    const { title, text } = FAILURE_MESSAGES[failure];
    super(isSave ? text + SAVE_UNCERTAIN : text);
    this.name = "AmsRequestError";
    this.title = title;
  }
}

export const SESSION_EXPIRED_TEXT = "Session is expired. Please re login to continue. Thank you.";

/** Thrown by amsPost when the AMS session has ended. */
export class AmsSessionExpiredError extends Error {
  constructor() {
    super(SESSION_EXPIRED_TEXT);
    this.name = "AmsSessionExpiredError";
  }
}

/** AMS reports an ended session on data requests as an ordinary failure with this wording. */
export function isSessionExpired(result: AmsResult<unknown> | null): boolean {
  if (!result || result.isSuccess !== false) return false;
  return /session is expired/i.test(`${result.errorMessage} ${result.errorShow}`);
}
