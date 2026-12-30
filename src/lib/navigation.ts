// Where the Back button of each page leads. Every page has one fixed parent, so Back works the
// same in a new tab and never leaves AMS. Reports open from the dashboard, so that is their parent.

export interface BackTarget {
  href: string;
  label: string;
}

const LOGIN: BackTarget = { href: "/login", label: "Back to Login" };
const DASHBOARD: BackTarget = { href: "/dashboard", label: "Back to Dashboard" };
const PENDING_TASKS: BackTarget = { href: "/dashboard/pending-task", label: "Back to Pending Tasks" };
const MOVEMENTS: BackTarget = { href: "/dashboard/attendance/movements", label: "Back to Movements" };
const WORK_ON_HOLIDAY: BackTarget = { href: "/dashboard/attendance/work-on-holiday", label: "Back to Work on Holiday" };
const OVER_TIME_REPORTS: BackTarget = { href: "/dashboard/reports/over-time-report", label: "Back to Over Time Reports" };

const PARENTS: Record<string, BackTarget> = {
  "/register": LOGIN,

  "/dashboard/pending-task": DASHBOARD,
  "/dashboard/my-tasks": DASHBOARD,
  "/dashboard/user-configuration": DASHBOARD,
  "/dashboard/flexible": DASHBOARD,
  "/dashboard/edit-profile": DASHBOARD,
  "/dashboard/change-password": DASHBOARD,

  "/dashboard/attendance/time-card": DASHBOARD,
  "/dashboard/attendance/submit-time-card": DASHBOARD,
  "/dashboard/attendance/leaves": DASHBOARD,
  "/dashboard/attendance/correction": DASHBOARD,
  "/dashboard/attendance/movements": DASHBOARD,
  "/dashboard/attendance/movements/pre": MOVEMENTS,
  "/dashboard/attendance/movements/post": MOVEMENTS,
  "/dashboard/attendance/movements/pre-bulk": MOVEMENTS,
  "/dashboard/attendance/movements/post-bulk": MOVEMENTS,
  "/dashboard/attendance/work-on-holiday": DASHBOARD,
  "/dashboard/attendance/work-on-holiday/pre": WORK_ON_HOLIDAY,
  "/dashboard/attendance/work-on-holiday/post": WORK_ON_HOLIDAY,
  "/dashboard/attendance/work-on-holiday/pre-bulk": WORK_ON_HOLIDAY,
  "/dashboard/attendance/work-on-holiday/post-bulk": WORK_ON_HOLIDAY,

  "/dashboard/reports/weekly-time-card": DASHBOARD,
  "/dashboard/reports/duty-roster": DASHBOARD,
  "/dashboard/reports/over-time-application": DASHBOARD,
  "/dashboard/reports/over-time-report": DASHBOARD,
  "/dashboard/reports/over-time-report/employees": OVER_TIME_REPORTS,
  "/dashboard/reports/over-time-report/skilled": OVER_TIME_REPORTS,
  "/dashboard/reports/over-time-report/nvq": OVER_TIME_REPORTS,
  "/dashboard/reports/over-time-report/casual": OVER_TIME_REPORTS,
  "/dashboard/reports/trainee-report": DASHBOARD,
  "/dashboard/reports/time-card-status": DASHBOARD,

  // Requests opened from Pending Tasks. The six edit pages that are not built yet are listed too,
  // so their "not found" page leads back to the list.
  "/dashboard/attendance/time-card/view": PENDING_TASKS,
  "/dashboard/attendance/time-card/edit": PENDING_TASKS,
  "/dashboard/roster/view": PENDING_TASKS,
  "/dashboard/pending-task/user-registration-edit": PENDING_TASKS,
  "/dashboard/attendance/correction/edit": PENDING_TASKS,
  "/dashboard/attendance/movements/post/edit": PENDING_TASKS,
  "/dashboard/attendance/movements/post-bulk/edit": PENDING_TASKS,
  "/dashboard/attendance/work-on-holiday/post/edit": PENDING_TASKS,
  "/dashboard/attendance/work-on-holiday/post-bulk/edit": PENDING_TASKS,
};

/** The Back target of a page, or null for the pages that have none (login, dashboard, unknown). */
export function backTarget(pathname: string): BackTarget | null {
  return PARENTS[pathname.replace(/\/$/, "").toLowerCase()] ?? null;
}
