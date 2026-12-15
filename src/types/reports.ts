// Shapes match the original AMS endpoints, including field casing and the HTML string fields.

export type { AmsResult } from "./ams";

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

// Over Time Report (all, skilled, NVQ and casual employees) and Trainee Report

export interface ReportDesignationType {
  DESIGNATION_TYPE_ID: string;
  DESIGNATION_TYPE: string;
}

export interface ReportDesignation {
  DESIGNATION_ID: string;
  DESIGNATION: string;
}

export type OverTimeMargin = "lessthan80" | "morethan80";

/** One employee's month; the same shape serves the all employees and casual reports. */
export interface EmployeeOverTimeRow {
  serialNumber: string;
  name: string;
  designation: string;
  serviceNumber: string;
  totalHrs: string;
  normalHPay: string;
  normalOT: string;
  sundayHPay: string;
  sundayOT: string;
  declaredHPay: string;
  declaredOT: string;
  holidayHPay: string;
  holidayOT: string;
  publicHPay: string;
  publicOT: string;
  billNo: string;
  workingDays: string;
}

export interface TraineePaymentRow {
  serialNumber: string;
  serviceNumber: string;
  name: string;
  workingDays: string;
  dailyPayment: string;
  totalPayment: string;
  signature: string;
}

export interface EmployeeReportBundle<Row> {
  tableData: Row[];
  /** Total and approval rows as HTML, inserted after <tbody>. */
  tableSumData: string;
  /** Report heading as HTML. */
  userHtml: string;
}

export interface NvqOverTimeBundle {
  /** The whole table as HTML, one column for each employee. */
  tableData: string;
  /** The approval table as HTML. */
  tableSumData: string;
  userHtml: string;
}

export interface AllEmployeesOverTimeRequest {
  /** yyyy/mm/dd, first day of the selected month */
  StartDate: string;
  overTimeMargin: OverTimeMargin;
  designationList: string[];
}

export interface TraineePaymentRequest {
  StartDate: string;
  /** yyyy/mm/dd, last day of the selected month */
  EndDate: string;
  locationId: string[];
}

export interface CasualOverTimeRequest extends TraineePaymentRequest {
  overTimeMargin: OverTimeMargin;
}

export interface NvqOverTimeRequest extends CasualOverTimeRequest {
  /** The selected locations' names, run together. */
  locationName: string;
}

// Time Card Status

export interface TimeCardStatusRequest {
  designationIdList: string[];
  /** yyyy/mm/dd, always the 1st or 16th */
  startDate: string;
  statusList: string[];
}

export interface TimeCardStatusRow {
  /** Empty when no time card was submitted. */
  TIMECARD_BASIC_ID: string;
  COUNT: string;
  /** "12345-Name" */
  EMPLOYEE_NUMBER: string;
  DURATION: string;
  LOCATION: string;
  DESIGNATION: string;
  STATUS: string;
  /** A pencil icon for completed time cards, otherwise empty. */
  ACTION: string;
  BACKGROUND_CSS: string;
}

export interface ReportSessionUser {
  callingName: string;
  locationId: string;
  /** Only "2" can change the Duty Roster location. */
  designationId: string;
}
