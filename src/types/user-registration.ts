export interface NotificationChannelSetting {
  sms: boolean;
  email: boolean;
}

export type NotificationRequestKey =
  | "accountRequest"
  | "attendanceRequest"
  | "leaveRequest"
  | "preWorkOnHolidayRequest"
  | "preMovementRequest"
  | "rosterRequest"
  | "movementClosureRequest"
  | "postWorkOnHolidayRequest"
  | "timeCardRequest"
  | "leaveCancelRequest"
  | "accountEditRequest";

export interface RegisterEmployeeFormData {
  // Personal Details
  username: string;
  gender: "Male" | "Female" | "Other";
  nameWithInitials: string;
  nameRepresentedByInitials: string;
  callingName: string;
  profilePhoto: File | null;
  epfNumber: string;
  locationId: string;
  designationTypeId: string;
  designationId: string;
  employeeType: string;
  dateOfBirth: string;
  nic: string;
  permanentAddress: string;
  distanceFromHomeToWorkKm: string;

  // Contact Details
  personalMobile: string;
  personalLand: string;
  officialMobile: string;
  officialLand: string;
  personalEmail: string;
  officialEmail: string;

  // Bank Details
  bankName: string;
  bankAccountNumber: string;
  bankBranch: string;
  bankCode: string;
  branchCode: string;
  passbookCopy: File | null;

  // Official Details
  immediateSupervisorId: string;
  permanentRecruitmentDate: string;
  currentWorkingPlace: string;
  recruitmentDateForCurrentPlace: string;
  previousWorkingPlaces: string;
  haveSubordinates: boolean;

  // Notification Details
  notifications: Record<NotificationRequestKey, NotificationChannelSetting>;
}

export const NOTIFICATION_ROWS: {
  key: NotificationRequestKey;
  label: string;
}[] = [
  { key: "accountRequest", label: "Account request" },
  { key: "attendanceRequest", label: "Attendance request" },
  { key: "leaveRequest", label: "Leave request" },
  { key: "preWorkOnHolidayRequest", label: "Pre Work on holiday request" },
  { key: "preMovementRequest", label: "Pre movement request" },
  { key: "rosterRequest", label: "Roster request" },
  { key: "movementClosureRequest", label: "Movement closure request" },
  { key: "postWorkOnHolidayRequest", label: "Post Work on holiday request" },
  { key: "timeCardRequest", label: "TimeCard request" },
  { key: "leaveCancelRequest", label: "Leave cancel request" },
  { key: "accountEditRequest", label: "Account edit request" },
];