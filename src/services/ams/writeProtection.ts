import "server-only";
import { lookup } from "node:dns/promises";
import { isDocumentAction, isLockedAction, isReadAction } from "./actions";
import { WRITE_BLOCKED, WRITE_BLOCKED_TEXT } from "./writeBlocked";

// Keeps every operation that can change data away from the AMS production server.
//
// callAms() is the only place in the app that contacts AMS, and it asks this file before each
// request. Only operations known to be reads pass. Everything else is refused, including any
// operation nobody has classified yet, whichever HTTP method is used.
//
// Writes can be enabled only for an approved test server, by whoever controls the server's
// environment (nothing sent by a browser is considered). All of these must hold:
//   1. AMS_WRITE_MODE=approved-test-server
//   2. AMS_TEST_BASE_URL is set to exactly the same address as AMS_BASE_URL
//   3. that address is not, and does not resolve to, a production server listed below
// Pointing AMS_BASE_URL back at production therefore locks writes again by itself.

const PRODUCTION_HOSTS = ["220.247.224.226"];

/** Original pages we open with GET to show them or to read their hidden inputs. */
const READ_PAGES = new Set([
  "attendance/employeeattendancecorrection",
  "attendance/employeemovementsclosure",
  "attendance/employeemovementsclosurebulk",
  "attendance/employeepremovements",
  "attendance/employeepremovementsbulk",
  "attendance/employeepreworkonholiday",
  "attendance/employeepreworkonholidaybulk",
  "attendance/employeepostworkonholiday",
  "attendance/employeepostworkonholidaybulk",
  "attendance/employeetimecardedit",
  "attendance/employeetimecardview",
  "attendance/leavemanagement",
  "attendance/movementmanagement",
  "attendance/submitattendance",
  "attendance/viewattendance",
  "attendance/workonholidaymanagement",
  "configuration/attendaceconfiguration",
  "configuration/edituser",
  "configuration/passwordchangeview",
  "configuration/userconfiguration",
  "main/categoryselect",
  "main/mytasks",
  "process/pendingtask",
  "report/overtimemanagement",
  "report/overtimepaymentapplication",
  "report/rosterdutyreport",
  "report/timecardstatusreport",
  "report/traineemployeepaymentreport",
  "report/weeklytimecardreport",
  "roster/employeerosterview",
]);

const SIGN_IN = "main/loginpressed";
const PROFILE_IMAGE = /^Data\/ProfileImages\/[^/\\]+$/i;

function isReadOnly(method: string, path: string): boolean {
  // The profile image route has already limited the file names; "%2e%2e" and the like stop here.
  if (PROFILE_IMAGE.test(path)) return method === "GET" && !/%2e%2e|%2f|%5c|\.\./i.test(path);
  // Plain Controller/Action only, so an address can't be disguised with dots, slashes or encoding.
  if (!/^[A-Za-z]+\/[A-Za-z]+$/.test(path)) return false;
  if (isLockedAction(path)) return false;
  if (method === "POST") return isReadAction(path) || path.toLowerCase() === SIGN_IN;
  if (method === "GET") return isDocumentAction(path) || READ_PAGES.has(path.toLowerCase());
  return false;
}

const trimSlash = (url: string) => url.trim().replace(/\/+$/, "");
const bareHost = (host: string) => host.replace(/^\[|\]$/g, "").replace(/\.$/, "").toLowerCase();

/** Whether the server is configured, in full, to write to an approved test server. */
export async function writesEnabled(): Promise<boolean> {
  if (process.env.AMS_WRITE_MODE !== "approved-test-server") return false;
  const target = trimSlash(process.env.AMS_BASE_URL ?? "");
  const approved = trimSlash(process.env.AMS_TEST_BASE_URL ?? "");
  if (!target || target !== approved) return false;
  try {
    const host = bareHost(new URL(target).hostname);
    const addresses = (await lookup(host, { all: true })).map((a) => a.address.toLowerCase());
    const isProduction = [host, ...addresses].some((name) =>
      // An IPv4 address can also be written inside an IPv6 one (::ffff:220.247.224.226).
      PRODUCTION_HOSTS.some((p) => name === p || name === `::ffff:${p}` || name === mappedIpv6(p)),
    );
    return !isProduction;
  } catch {
    return false;
  }
}

/** "220.247.224.226" -> "::ffff:dcf7:e0e2", the way URL and DNS print a mapped address. */
function mappedIpv6(ipv4: string): string {
  const [a, b, c, d] = ipv4.split(".").map(Number);
  return `::ffff:${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
}

export class WriteBlockedError extends Error {
  constructor(operation: string) {
    super(`Write operations are disabled: ${operation}`);
    this.name = "WriteBlockedError";
  }
}

/** Throws before anything is sent unless the operation is a known read or writes are enabled. */
export async function assertAllowed(method: string, path: string): Promise<void> {
  if (isReadOnly(method, path) || (await writesEnabled())) return;
  console.warn(`[AMS write lock] blocked ${method} ${path}`);
  throw new WriteBlockedError(`${method} ${path}`);
}

/** The gateway's answer to a blocked operation: a failure, never a success. */
export function writeBlockedResponse(): Response {
  return Response.json(
    {
      isSuccess: false,
      errorShow: "",
      errorMessage: WRITE_BLOCKED_TEXT,
      exceptionDetail: null,
      dataBundle: null,
      code: WRITE_BLOCKED,
    },
    { status: 403, headers: { "Cache-Control": "no-store" } },
  );
}
