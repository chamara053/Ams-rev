// Shapes match the original AMS endpoints, including field casing and the HTML string fields.

/** Response envelope used by every AMS endpoint. */
export interface AmsResult<T> {
  isSuccess: boolean;
  errorShow: string | null;
  errorMessage: string | null;
  exceptionDetail: string | null;
  dataBundle: T;
}

export interface ReportUser {
  USERNAME: string;
  CALLING_NAME: string;
  DESIGNATION: string;
}

export interface ReportLocation {
  LOCATION_ID: string;
  CREATED_DTM: string;
  LOCATION: string;
  COST_CENTRE: string;
  END_DTM: string;
}

// Weekly Time Card

export interface WeeklyTimeCardRequest {
  employeeNumber: string;
  /** mm/dd/yyyy, always the 1st or 16th */
  StartDate: string;
}

export interface WeeklyTimeCardRow {
  serviceNumber: string;
  /** dd/mm/yyyy */
  dateValue: string;
  /** yyyy/mm/dd */
  date: string;
  job: string;
  inTime: string;
  outTime: string;
  duration: string;
  normalHPay: string;
  normalOT: string;
  sundayHPay: string;
  sundayOT: string;
  holidayHPay: string;
  holidayOT: string;
  declaredHPay: string;
  declaredOT: string;
  /** Unallocated time A-E, sent as checkbox HTML. */
  A: string;
  B: string;
  C: string;
  D: string;
  E: string;
  Remarks: string;
  TotalOTHrs: string;
  /** e.g. "sunday-background"; missing on normal days. */
  backgroundCss?: string | null;
}

export interface WeeklyTimeCardSignatures {
  /** Image source, or "AA" when there's no signature. */
  LC: string;
  ES: string;
  EE: string;
  AC: string;
}

export interface WeeklyTimeCardBundle {
  /** HTML */
  userHtml: string;
  tableData: WeeklyTimeCardRow[];
  /** Total rows as HTML, inserted after <tbody>. */
  lastRowHtml: string;
  signatureData: WeeklyTimeCardSignatures;
}

// Duty Roster

export interface DutyRosterRequest {
  employeeNumber: string;
  /** yyyy/mm/dd, first day of the selected month */
  startDate: string;
  /** yyyy/mm/dd, last day of the selected month */
  endDate: string;
  location: string;
}

export interface DutyRosterBundle {
  /** The whole roster table as HTML. */
  tableData: string;
}

// Over Time Application

export interface OverTimeRequest {
  employeeNumber: string;
  /** yyyy/mm/dd, first day of the selected month */
  StartDate: string;
}

export interface OverTimeRow {
  serviceNumber: string;
  dateValue: string;
  date: string;
  job: string;
  inTime: string;
  outTime: string;
  duration?: string;
  othrs: string;
  reason: string;
}

export interface OverTimeBundle {
  tableData: OverTimeRow[];
  /** Total rows as HTML, inserted after <tbody>. */
  tableSumData: string;
  /** Approval block as HTML. */
  bottomDetails: string;
  /** Not sent by the original server for this report. */
  userHtml?: string;
}

export interface ReportSessionUser {
  callingName: string;
  locationId: string;
  /** Only "2" can change the Duty Roster location. */
  designationId: string;
}
