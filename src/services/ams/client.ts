import type { AmsResult, SessionUser } from "@/types/ams";
import { isWriteAction, type AmsAction, type AmsGetAction } from "./actions";
import { AmsRequestError, AmsSessionExpiredError, isSessionExpired, type AmsFailure } from "./failures";
import { AmsWriteBlockedError, WRITE_BLOCKED } from "./writeBlocked";

// Browser side of the gateway. Every module calls the AMS server through these.

function goToLogin(): never {
  // A full page load on purpose: it drops everything the expired session had loaded.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/login");
  throw new Error("Session expired");
}

/** Which failure the gateway reported; anything else is an error from AMS itself. */
async function failureOf(response: Response): Promise<AmsFailure> {
  const body = (await response.json().catch(() => null)) as { failure?: AmsFailure } | null;
  return body?.failure ?? "error";
}

/**
 * Posts to an original MVC action. Pass a plain object for the JSON actions, or FormData
 * for the ones the original sends as multipart (file uploads). When there is no usable answer it
 * throws, and useAjax() tells the user.
 */
export async function amsPost<T>(action: AmsAction, body: unknown = {}): Promise<AmsResult<T>> {
  const isForm = body instanceof FormData;
  const isSave = isWriteAction(action);
  let response: Response;
  try {
    response = await fetch(`/api/ams/${action}`, {
      method: "POST",
      headers: isForm ? undefined : { "Content-Type": "application/json; charset=utf-8" },
      body: isForm ? body : JSON.stringify(body),
    });
  } catch {
    // Leaving the page cancels its requests too. The short wait lets the page go without a message.
    await new Promise((resolve) => setTimeout(resolve, 500));
    throw new AmsRequestError("offline", isSave);
  }

  if (response.status === 401) throw new AmsSessionExpiredError();
  if (response.status === 403) {
    const refusal = (await response.json().catch(() => null)) as { code?: string } | null;
    if (refusal?.code === WRITE_BLOCKED) throw new AmsWriteBlockedError();
  }
  if (!response.ok) throw new AmsRequestError(await failureOf(response), isSave);
  const result = (await response.json().catch(() => {
    throw new AmsRequestError("error", isSave);
  })) as AmsResult<T>;
  if (isSessionExpired(result)) throw new AmsSessionExpiredError();
  return result;
}

/** Address for one of the document actions the original opens with a plain GET. */
export function documentUrl(action: AmsGetAction, documentPath: string): string {
  return `/api/ams/${action}?documentPath=${encodeURIComponent(documentPath)}`;
}

/** Address for Process/DocumentDownloadRequested. */
export function documentDownloadUrl(documentPath: string): string {
  return documentUrl("Process/DocumentDownloadRequested", documentPath);
}

let sessionUser: Promise<SessionUser> | null = null;

/** The signed-in user's name and work location, fetched once per page load. */
export function fetchSessionUser(): Promise<SessionUser> {
  sessionUser ??= fetch("/api/auth/session").then((response) => {
    if (response.status === 401) goToLogin();
    return response.json() as Promise<SessionUser>;
  });
  return sessionUser;
}

/**
 * The message the original pages show when an action fails: errorMessage, a space, then
 * errorShow, concatenated as-is.
 */
export function amsErrorText(result: Pick<AmsResult<unknown>, "errorMessage" | "errorShow">): string {
  return `${result.errorMessage} ${result.errorShow}`;
}
