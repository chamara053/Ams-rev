// Every MVC action the original front end calls, grouped by what it does to AMS data. The
// gateway forwards only these, and writeProtection.ts decides from the groups what may run.
// A new action must be put in one of the groups; anything not listed as a read is blocked.

/** Only return data: the original calls them to fill lists, forms, dialogs and reports. */
const READ_ACTIONS = [
  // Attendance
  "Attendance/AllLeaveReasonsRequested",
  "Attendance/AttendaceDataRequested",
  "Attendance/CalculateTimeDuration",
  "Attendance/CoveringUpOfficerRequested",
  "Attendance/EligibleLeaveTypeRequested",
  "Attendance/EmployeeAttendaceDataRequested",
  "Attendance/GetActualSwipedTime",
  "Attendance/GetSeperateClosersBulkForMovementRequest",
  "Attendance/GetSeperateClosersForMovementRequest",
  "Attendance/LeaveCountRequested",
  "Attendance/LeaveDetailsRequested",
  "Attendance/LeaveUtilizationRequested",
  "Attendance/MaternityClosingDateRequested",
  "Attendance/RequestAllApprovedPreMovementBulkRequest",
  "Attendance/RequestAllApprovedPreMovementRequest",
  "Attendance/SubTypesForLeaveTypeRequested",
  "Attendance/SubmissionStatusRequested",
  "Attendance/SwipeDetailsRequested",
  // Configuration
  "Configuration/AllDesignationsRequested",
  "Configuration/ConfigurationDataRequested",
  "Configuration/EditUserInitialDataRequested",
  "Configuration/GetAllDesignations",
  "Configuration/GetAllDesignationsTypes",
  "Configuration/GetAllUersForDesignationId",
  // Despite their names, the next two return the current values for the edit dialogs. The
  // dialogs save through UserConfigurationUpdated and UserDetailsUpdated.
  "Configuration/UpdatePrivilegeDataRequested",
  "Configuration/UpdateUserInitialDataRequested",
  "Configuration/UserDetailsRequested",
  "Configuration/UserListRequested",
  // Holiday
  "Holiday/GetPreWorkOnHolidaySubData",
  "Holiday/RequestAllApprovedPreWorkOnHolidayBulkRequests",
  "Holiday/RequestAllApprovedPreWorkOnHolidayRequests",
  // Main (Main/LogInPressed is only called by the sign-in route)
  "Main/AllActiveStatusesRequested",
  "Main/AllDesignationTypesRequested",
  "Main/AllDesignationsRequested",
  "Main/AllLocationsRequested",
  "Main/AllSupervisorsRequested",
  "Main/MyTasksRequested",
  // Process
  "Process/AllRequestTypesRequested",
  "Process/AllSubordinatesRequested",
  "Process/EmployeeRequestDetailsRequested",
  "Process/LoadLocations",
  "Process/LoadUpdateStatus",
  "Process/LoadUserData",
  "Process/PendingSelfTasksRequested",
  "Process/PendingTasksRequested",
  "Process/RequestDetailsRequested",
  "Process/RequestHistoryRequested",
  "Process/UserDataRequested",
  "Process/UsersRequested",
  // Report
  "Report/OTDataRequested",
  "Report/OTDataRequestedForAllEmployees",
  "Report/OTDataRequestedForCasualEmployees",
  "Report/OTDataRequestedForDesignation",
  "Report/OTDataRequestedForNVQEmployees",
  "Report/PaymentRequestedForTraineeEmployees",
  "Report/RosterDataRequested",
  "Report/TimecardStatusReportRequested",
  "Report/WeeklyDataRequested",
  // Roster
  "Roster/EmployeeRosterDataRequested",
] as const;

/** Create, change, approve, cancel or remove AMS records. */
const WRITE_ACTIONS = [
  // Attendance
  "Attendance/EmployeeAttendaceDataApproved",
  "Attendance/LeaveCancelRequested",
  "Attendance/LeaveRequestSubmitted",
  "Attendance/PreMovementDataSubmitted",
  "Attendance/SaveAttendanceCorrectionData",
  "Attendance/SaveMovementCloserRequests",
  "Attendance/SubmitPostmovementBulk",
  "Attendance/SubmitPremovementBulk",
  "Attendance/TimeCardDeleteRequested",
  "Attendance/TimecardAttendanceSubmitted",
  "Attendance/TimecardTemporarySaveRequested",
  // Configuration
  "Configuration/EditUserAccountRequested",
  "Configuration/PasswordChangeRequested",
  "Configuration/ResetPasswordRequested",
  "Configuration/SubmitBulkConfigurationData",
  "Configuration/SubmitConfigurationData",
  "Configuration/UserConfigurationUpdated",
  "Configuration/UserDetailsUpdated",
  "Configuration/UserTerminationRequested",
  // Holiday
  "Holiday/SaveWorkOnHolidayRequests",
  "Holiday/UpdateWorkOnHolidayProgress",
  "Holiday/UpdateWorkOnHolidayProgressBulk",
  "Holiday/submitWorkOnHolidayBulkRequests",
  // Main
  "Main/NewUserAccountRequested",
  // Process
  "Process/BulkTaskStatusUpdated",
  "Process/TaskStatusUpdated",
  // Roster
  "Roster/EmployeeRosterDataApproved",
] as const;

/**
 * Checks the original runs just before a save. They look like reads, but have never been run
 * against AMS from here and their server code has not been seen, so they count as writes.
 */
const UNCONFIRMED_ACTIONS = [
  "Attendance/CheckForEmployeeLeave",
  "Attendance/CheckForEmployeeLeaveBulk",
  "Attendance/CheckForOverlappigMovements",
  "Attendance/CheckForOverlappigMovementsBulk",
  "Attendance/LeaveInputEligibilityRequested",
  "Holiday/checkForExisiting",
  "Holiday/checkForExisitingBulkHolidays",
  "Holiday/checkForSwipeData",
] as const;

export type AmsAction =
  | (typeof READ_ACTIONS)[number]
  | (typeof WRITE_ACTIONS)[number]
  | (typeof UNCONFIRMED_ACTIONS)[number];

// Actions the original opens with GET (window.open or a link) instead of POST: attached documents.
const GET_ACTIONS = [
  "Process/DocumentDownloadRequested",
  "Process/DocumentPdfRequested",
  "Process/DocumentRequested",
] as const;

// The registration page is public, so its lists and its request work without a session.
const PUBLIC_ACTIONS = [
  "Main/AllDesignationTypesRequested",
  "Main/AllDesignationsRequested",
  "Main/AllLocationsRequested",
  "Main/AllSupervisorsRequested",
  "Main/NewUserAccountRequested",
] as const satisfies readonly AmsAction[];

export type AmsGetAction = (typeof GET_ACTIONS)[number];

const postActions = new Set<string>([...READ_ACTIONS, ...WRITE_ACTIONS, ...UNCONFIRMED_ACTIONS]);
const getActions = new Set<string>(GET_ACTIONS);
const publicActions = new Set<string>(PUBLIC_ACTIONS);

export function isPostAction(path: string): path is AmsAction {
  return postActions.has(path);
}

export function isGetAction(path: string): path is AmsGetAction {
  return getActions.has(path);
}

/** Whether AMS answers this action before sign-in. */
export const isPublicAction = (path: string) => publicActions.has(path);

// MVC matches addresses without regard to case, so the lock does too.
const lower = (paths: readonly string[]) => new Set(paths.map((p) => p.toLowerCase()));
const readActions = lower(READ_ACTIONS);
const lockedActions = lower([...WRITE_ACTIONS, ...UNCONFIRMED_ACTIONS]);
const writeActions = lower(WRITE_ACTIONS);
const documentActions = lower(GET_ACTIONS);

export const isReadAction = (path: string) => readActions.has(path.toLowerCase());
export const isLockedAction = (path: string) => lockedActions.has(path.toLowerCase());
export const isWriteAction = (path: string) => writeActions.has(path.toLowerCase());
export const isDocumentAction = (path: string) => documentActions.has(path.toLowerCase());
