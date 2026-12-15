// Shared by the gateway and the pages: how a blocked write is marked and explained. The lock
// itself is on the server, in writeProtection.ts.
export const WRITE_BLOCKED = "AMS_WRITE_BLOCKED";

export const WRITE_BLOCKED_TITLE = "Saving is disabled";

export const WRITE_BLOCKED_TEXT =
  "Write operations are temporarily disabled because no approved test environment is configured. " +
  "Your request was not sent to AMS and no records were changed.";

/** Thrown by amsPost when the gateway refuses a write. */
export class AmsWriteBlockedError extends Error {
  constructor() {
    super(WRITE_BLOCKED_TEXT);
    this.name = "AmsWriteBlockedError";
  }
}
