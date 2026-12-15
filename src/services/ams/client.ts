import type { AmsResult, SessionUser } from "@/types/ams";
import type { AmsAction, AmsGetAction } from "./actions";
import { AmsWriteBlockedError, WRITE_BLOCKED } from "./writeBlocked";

// Browser side of the gateway. Every module calls the AMS server through these.

function goToLogin(): never {
  // A full page load on purpose: it drops everything the expired session had loaded.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/login");
  throw new Error("Session expired");
}

/**
 * Posts to an original MVC action. Pass a plain object for the JSON actions, or FormData
 * for the ones the original sends as multipart (file uploads).
 */
export async function amsPost<T>(action: AmsAction, body: unknown = {}): Promise<AmsResult<T>> {
  const isForm = body instanceof FormData;
  const response = await fetch(`/api/ams/${action}`, {
    method: "POST",
    headers: isForm ? undefined : { "Content-Type": "application/json; charset=utf-8" },
    body: isForm ? body : JSON.stringify(body),
  });

  if (response.status === 401) goToLogin();
  if (response.status === 403) {
    const refusal = (await response.json().catch(() => null)) as { code?: string } | null;
    if (refusal?.code === WRITE_BLOCKED) throw new AmsWriteBlockedError();
  }
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return (await response.json()) as AmsResult<T>;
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
