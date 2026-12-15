// Original AMS page addresses and the routes that replace them. The server sometimes sends
// one of these back (for example the page to open after sign-in), so we translate it here.
const ORIGINAL_TO_APP: Record<string, string> = {
  "/main/categoryselect": "/dashboard",
  "/main/userregistration": "/register",
  "/main/mytasks": "/dashboard/my-tasks",
  "/process/pendingtask": "/dashboard/pending-task",
  "/attendance/viewattendance": "/dashboard/attendance/time-card",
  "/attendance/submitattendance": "/dashboard/attendance/submit-time-card",
  "/attendance/leavemanagement": "/dashboard/attendance/leaves",
  "/attendance/movementmanagement": "/dashboard/attendance/movements",
  "/attendance/employeepremovements": "/dashboard/attendance/movements/pre",
  "/attendance/employeemovementsclosure": "/dashboard/attendance/movements/post",
  "/attendance/employeepremovementsbulk": "/dashboard/attendance/movements/pre-bulk",
  "/attendance/employeemovementsclosurebulk": "/dashboard/attendance/movements/post-bulk",
  "/attendance/workonholidaymanagement": "/dashboard/attendance/work-on-holiday",
  "/attendance/employeepreworkonholiday": "/dashboard/attendance/work-on-holiday/pre",
  "/attendance/employeepostworkonholiday": "/dashboard/attendance/work-on-holiday/post",
  "/attendance/employeepreworkonholidaybulk": "/dashboard/attendance/work-on-holiday/pre-bulk",
  "/attendance/employeepostworkonholidaybulk": "/dashboard/attendance/work-on-holiday/post-bulk",
  "/attendance/employeeattendancecorrection": "/dashboard/attendance/correction",
  "/configuration/userconfiguration": "/dashboard/user-configuration",
  "/configuration/attendaceconfiguration": "/dashboard/flexible",
  "/configuration/edituser": "/dashboard/edit-profile",
  "/configuration/passwordchangeview": "/dashboard/change-password",
  "/report/weeklytimecardreport": "/dashboard/reports/weekly-time-card",
  "/report/rosterdutyreport": "/dashboard/reports/duty-roster",
  "/report/overtimepaymentapplication": "/dashboard/reports/over-time-application",
  "/report/overtimemanagement": "/dashboard/reports/over-time-report",
  "/report/overtimepaymentreport": "/dashboard/reports/over-time-report/employees",
  "/report/skilledemployeesovertimepaymentreport": "/dashboard/reports/over-time-report/skilled",
  "/report/nvqemployeesovertimepaymentreport": "/dashboard/reports/over-time-report/nvq",
  "/report/casualemployeesovertimepaymentreport": "/dashboard/reports/over-time-report/casual",
  "/report/traineemployeepaymentreport": "/dashboard/reports/trainee-report",
  "/report/timecardstatusreport": "/dashboard/reports/time-card-status",
  // Opened from Pending Tasks with the request in the query string; built in Stage 8.
  "/process/userregistrationedit": "/dashboard/pending-task/user-registration-edit",
  "/holiday/employeepostworkonholidayedit": "/dashboard/attendance/work-on-holiday/post/edit",
  "/holiday/employeepostworkonholidaybulkedit": "/dashboard/attendance/work-on-holiday/post-bulk/edit",
  "/attendance/employeemovementsclosureedit": "/dashboard/attendance/movements/post/edit",
  "/attendance/employeemovementsclosurebulkedit": "/dashboard/attendance/movements/post-bulk/edit",
  "/attendance/employeeattendancecorrectionedit": "/dashboard/attendance/correction/edit",
  "/attendance/employeetimecardedit": "/dashboard/attendance/time-card/edit",
  "/attendance/employeetimecardview": "/dashboard/attendance/time-card/view",
  "/roster/employeerosterview": "/dashboard/roster/view",
};

/** Maps an original AMS address (absolute or relative, with or without /AMSCEB) to our route. */
export function toAppRoute(originalUrl: string | null | undefined, fallback = "/dashboard"): string {
  if (!originalUrl) return fallback;
  let path = originalUrl.trim();
  try {
    path = new URL(path, "http://ams.local").pathname;
  } catch {
    return fallback;
  }
  path = path.replace(/^\/amsceb/i, "").replace(/\/$/, "").toLowerCase();
  return ORIGINAL_TO_APP[path] ?? fallback;
}

const APP_TO_ORIGINAL = new Map(Object.entries(ORIGINAL_TO_APP).map(([original, app]) => [app, original]));

/** The page the original opens after sign-in; also used for our pages that have no single original. */
export const ORIGINAL_HOME_PAGE = "Main/categoryselect";

/**
 * The original page (e.g. "Report/weeklytimecardreport") that matches one of our addresses,
 * absolute or relative. Our pages without a match fall back to the original home page.
 */
export function toOriginalPage(appUrl: string | null | undefined): string {
  if (!appUrl) return ORIGINAL_HOME_PAGE;
  let path: string;
  try {
    path = new URL(appUrl, "http://app.local").pathname.replace(/\/$/, "").toLowerCase();
  } catch {
    return ORIGINAL_HOME_PAGE;
  }
  const original = APP_TO_ORIGINAL.get(path);
  if (!original) return ORIGINAL_HOME_PAGE;
  const [, controller, action] = original.split("/");
  return `${controller[0].toUpperCase()}${controller.slice(1)}/${action}`;
}
