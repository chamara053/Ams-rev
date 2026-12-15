// Data access for the Reports pages, through the AMS gateway.
import type {
  AllEmployeesOverTimeRequest,
  AmsResult,
  CasualOverTimeRequest,
  DutyRosterBundle,
  DutyRosterRequest,
  EmployeeOverTimeRow,
  EmployeeReportBundle,
  NvqOverTimeBundle,
  NvqOverTimeRequest,
  OverTimeBundle,
  OverTimeRequest,
  ReportDesignation,
  ReportDesignationType,
  ReportLocation,
  ReportSessionUser,
  ReportUser,
  TimeCardStatusRequest,
  TimeCardStatusRow,
  TraineePaymentRequest,
  TraineePaymentRow,
  WeeklyTimeCardBundle,
  WeeklyTimeCardRequest,
} from "@/types/reports";
import { amsPost, fetchSessionUser } from "@/services/ams/client";

export interface ReportsApi {
  getSessionUser(): Promise<ReportSessionUser>;
  /** Weekly Time Card employee list. */
  usersRequested(): Promise<AmsResult<ReportUser[]>>;
  /** Duty Roster and Over Time employee list. */
  loadUserData(): Promise<AmsResult<ReportUser[]>>;
  loadLocations(): Promise<AmsResult<ReportLocation[]>>;
  weeklyDataRequested(req: WeeklyTimeCardRequest): Promise<AmsResult<WeeklyTimeCardBundle>>;
  rosterDataRequested(req: DutyRosterRequest): Promise<AmsResult<DutyRosterBundle>>;
  otDataRequested(req: OverTimeRequest): Promise<AmsResult<OverTimeBundle>>;
  designationTypes(): Promise<AmsResult<ReportDesignationType[]>>;
  /** The designations of one type. */
  designationsOfType(designationTypeId: string | null): Promise<AmsResult<ReportDesignation[]>>;
  /** The designations of several types together. */
  designationsOfTypes(designationTypeIdList: string[]): Promise<AmsResult<ReportDesignation[]>>;
  usersOfDesignation(designationId: string | null): Promise<AmsResult<ReportUser[]>>;
  allEmployeesOverTime(req: AllEmployeesOverTimeRequest): Promise<AmsResult<EmployeeReportBundle<EmployeeOverTimeRow>>>;
  skilledEmployeeOverTime(req: OverTimeRequest): Promise<AmsResult<OverTimeBundle>>;
  nvqEmployeesOverTime(req: NvqOverTimeRequest): Promise<AmsResult<NvqOverTimeBundle>>;
  casualEmployeesOverTime(req: CasualOverTimeRequest): Promise<AmsResult<EmployeeReportBundle<EmployeeOverTimeRow>>>;
  traineePayments(req: TraineePaymentRequest): Promise<AmsResult<EmployeeReportBundle<TraineePaymentRow>>>;
  timeCardStatus(req: TimeCardStatusRequest): Promise<AmsResult<TimeCardStatusRow[]>>;
}

const reportsApi: ReportsApi = {
  async getSessionUser() {
    const user = await fetchSessionUser();
    return { callingName: user.callingName, locationId: user.locationId, designationId: user.designationId };
  },
  usersRequested: () => amsPost<ReportUser[]>("Process/UsersRequested"),
  loadUserData: () => amsPost<ReportUser[]>("Process/LoadUserData"),
  loadLocations: () => amsPost<ReportLocation[]>("Process/LoadLocations"),
  weeklyDataRequested: (req) => amsPost<WeeklyTimeCardBundle>("Report/WeeklyDataRequested", req),
  rosterDataRequested: (req) => amsPost<DutyRosterBundle>("Report/RosterDataRequested", req),
  otDataRequested: (req) => amsPost<OverTimeBundle>("Report/OTDataRequested", req),
  designationTypes: () => amsPost("Configuration/GetAllDesignationsTypes"),
  designationsOfType: (designationTypeId) => amsPost("Configuration/GetAllDesignations", { designationTypeId }),
  designationsOfTypes: (designationTypeIdList) =>
    amsPost("Configuration/AllDesignationsRequested", { designationTypeIdList }),
  usersOfDesignation: (designationId) => amsPost("Configuration/GetAllUersForDesignationId", { designationId }),
  allEmployeesOverTime: (req) => amsPost("Report/OTDataRequestedForAllEmployees", req),
  skilledEmployeeOverTime: (req) => amsPost("Report/OTDataRequestedForDesignation", req),
  nvqEmployeesOverTime: (req) => amsPost("Report/OTDataRequestedForNVQEmployees", req),
  casualEmployeesOverTime: (req) => amsPost("Report/OTDataRequestedForCasualEmployees", req),
  traineePayments: (req) => amsPost("Report/PaymentRequestedForTraineeEmployees", req),
  timeCardStatus: (req) => amsPost("Report/TimecardStatusReportRequested", req),
};

export function getReportsApi(): ReportsApi {
  return reportsApi;
}
