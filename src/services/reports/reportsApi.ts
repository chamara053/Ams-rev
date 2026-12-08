/**
 * Data access for the Reports pages.
 *
 * Set NEXT_PUBLIC_AMS_API_BASE_URL (e.g. "/AMSCEB" behind a same-origin proxy) to call
 * the original AMS endpoints; otherwise the mock is used. The original server uses
 * its own session cookie, so requests must come from the same origin or a proxy.
 */
import type {
  AmsResult,
  DutyRosterBundle,
  DutyRosterRequest,
  OverTimeBundle,
  OverTimeRequest,
  ReportLocation,
  ReportSessionUser,
  ReportUser,
  WeeklyTimeCardBundle,
  WeeklyTimeCardRequest,
} from "@/types/reports";
import { MockReportsApi } from "./mockReportsApi";

export interface ReportsApi {
  /** Rendered server-side on the original; there is no endpoint for it. */
  getSessionUser(): Promise<ReportSessionUser>;
  /** Weekly Time Card employee list. */
  usersRequested(): Promise<AmsResult<ReportUser[]>>;
  /** Duty Roster and Over Time employee list. */
  loadUserData(): Promise<AmsResult<ReportUser[]>>;
  loadLocations(): Promise<AmsResult<ReportLocation[]>>;
  weeklyDataRequested(req: WeeklyTimeCardRequest): Promise<AmsResult<WeeklyTimeCardBundle>>;
  rosterDataRequested(req: DutyRosterRequest): Promise<AmsResult<DutyRosterBundle>>;
  otDataRequested(req: OverTimeRequest): Promise<AmsResult<OverTimeBundle>>;
}

export class HttpReportsApi implements ReportsApi {
  constructor(private readonly baseUrl: string) {}

  private async post<T>(path: string, body: unknown): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    return (await response.json()) as T;
  }

  async getSessionUser(): Promise<ReportSessionUser> {
    // TODO: read these from the shared auth/session once it exposes them.
    return {
      callingName: process.env.NEXT_PUBLIC_AMS_CALLING_NAME ?? "User",
      locationId: process.env.NEXT_PUBLIC_AMS_LOCATION_ID ?? "1",
      designationId: process.env.NEXT_PUBLIC_AMS_DESIGNATION_ID ?? "",
    };
  }

  usersRequested() {
    return this.post<AmsResult<ReportUser[]>>("/Process/UsersRequested", {});
  }

  loadUserData() {
    return this.post<AmsResult<ReportUser[]>>("/Process/LoadUserData", {});
  }

  loadLocations() {
    return this.post<AmsResult<ReportLocation[]>>("/Process/LoadLocations", {});
  }

  weeklyDataRequested(req: WeeklyTimeCardRequest) {
    return this.post<AmsResult<WeeklyTimeCardBundle>>("/Report/WeeklyDataRequested", req);
  }

  rosterDataRequested(req: DutyRosterRequest) {
    return this.post<AmsResult<DutyRosterBundle>>("/Report/RosterDataRequested", req);
  }

  otDataRequested(req: OverTimeRequest) {
    return this.post<AmsResult<OverTimeBundle>>("/Report/OTDataRequested", req);
  }
}

let instance: ReportsApi | null = null;

export function getReportsApi(): ReportsApi {
  if (!instance) {
    const base = process.env.NEXT_PUBLIC_AMS_API_BASE_URL;
    instance = base ? new HttpReportsApi(base.replace(/\/$/, "")) : new MockReportsApi();
  }
  return instance;
}
