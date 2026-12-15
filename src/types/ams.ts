// Shapes shared by every module. Field names follow the original AMS server exactly.

/** Response envelope returned by every AMS MVC action. */
export interface AmsResult<T> {
  isSuccess: boolean;
  errorShow: string | null;
  errorMessage: string | null;
  exceptionDetail: string | null;
  dataBundle: T;
}

/** The signed-in user, read from Configuration/EditUserInitialDataRequested at sign-in. */
export interface SessionUser {
  username: string;
  callingName: string;
  locationId: string;
  location: string;
  designationId: string;
  designation: string;
}

/** REQUEST_TYPE_ID values used by Process/PendingSelfTasksRequested and the request screens. */
export const REQUEST_TYPE = {
  account: 1,
  attendanceCorrection: 2,
  leave: 3,
  preWorkOnHoliday: 4,
  preMovement: 5,
  roster: 6,
  movementClosure: 7,
  workOnHolidayProgress: 8,
  profileEdit: 11,
  preMovementBulk: 13,
  movementClosureBulk: 14,
  preWorkOnHolidayBulk: 15,
  workOnHolidayProgressBulk: 16,
} as const;

export type RequestTypeId = (typeof REQUEST_TYPE)[keyof typeof REQUEST_TYPE];
