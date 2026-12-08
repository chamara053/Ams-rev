/**
 * Mock data for the Reports pages. Everything here is made up: no real CEB
 * employees, locations or attendance records.
 *
 * Response shapes and HTML fragments match the original endpoints. The times,
 * OT hours and roster codes are fixed sample values; the real OT and roster
 * rules live on the original server.
 */
import type {
  AmsResult,
  DutyRosterBundle,
  DutyRosterRequest,
  OverTimeBundle,
  OverTimeRequest,
  OverTimeRow,
  ReportLocation,
  ReportSessionUser,
  ReportUser,
  WeeklyTimeCardBundle,
  WeeklyTimeCardRequest,
  WeeklyTimeCardRow,
} from "@/types/reports";
import type { ReportsApi } from "./reportsApi";
import {
  SHORT_DAY_NAMES,
  lastDayOfMonth,
  pad2,
  parseMdy,
  toDmySlash,
  toYmdSlash,
} from "@/lib/reports/dates";

const LATENCY_MS = 400;

const MOCK_SESSION: ReportSessionUser = {
  callingName: "Sample",
  locationId: "1",
  designationId: "7",
};

interface MockEmployee extends ReportUser {
  nameWithInitials: string;
  costCentre: string;
  locationId: string;
}

const MOCK_EMPLOYEES: MockEmployee[] = [
  { USERNAME: "00001", CALLING_NAME: "Sample", DESIGNATION: "Data Entry Operator", nameWithInitials: "S.A.Sample (Mock)", costCentre: "000.00", locationId: "1" },
  { USERNAME: "00002", CALLING_NAME: "Demo", DESIGNATION: "Linesman", nameWithInitials: "D.E.Demo (Mock)", costCentre: "000.00", locationId: "1" },
  { USERNAME: "00003", CALLING_NAME: "Test", DESIGNATION: "Driver", nameWithInitials: "T.E.Test (Mock)", costCentre: "000.10", locationId: "2" },
];

const MOCK_LOCATIONS: ReportLocation[] = [
  { LOCATION_ID: "1", CREATED_DTM: "1/1/2024 12:00:00 AM", LOCATION: "Sample Location A (Mock)", COST_CENTRE: "000.00", END_DTM: "" },
  { LOCATION_ID: "2", CREATED_DTM: "1/1/2024 12:00:00 AM", LOCATION: "Sample Location B (Mock)", COST_CENTRE: "000.10", END_DTM: "" },
  { LOCATION_ID: "3", CREATED_DTM: "1/1/2024 12:00:00 AM", LOCATION: "Sample Location C (Mock)", COST_CENTRE: "000.20", END_DTM: "" },
];

// Fake holiday on the 8th of every month.
const isMockHoliday = (d: Date) => d.getDate() === 8;

const ok = <T,>(dataBundle: T): AmsResult<T> => ({
  isSuccess: true,
  errorShow: null,
  errorMessage: null,
  exceptionDetail: null,
  dataBundle,
});

const fail = <T,>(dataBundle: T, errorMessage: string, errorShow: string): AmsResult<T> => ({
  isSuccess: false,
  errorShow,
  errorMessage,
  exceptionDetail: null,
  dataBundle,
});

const delay = <T,>(value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), LATENCY_MS));

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const findEmployee = (no: string) => MOCK_EMPLOYEES.find((e) => e.USERNAME === no) ?? MOCK_EMPLOYEES[0];

const SAMPLE_DAYS = [
  { inTime: "08:35", outTime: "16:21", duration: "07:46", ot: "" },
  { inTime: "08:26", outTime: "18:31", duration: "10:05", ot: "2.25" },
  { inTime: "08:31", outTime: "18:20", duration: "09:49", ot: "2" },
  { inTime: "08:34", outTime: "16:26", duration: "07:52", ot: "" },
  { inTime: "08:25", outTime: "18:30", duration: "10:05", ot: "2.25" },
  { inTime: "08:27", outTime: "18:21", duration: "09:54", ot: "2" },
  { inTime: "08:30", outTime: "17:37", duration: "09:07", ot: "1.25" },
];

function sampleFor(d: Date, today: Date) {
  const dow = d.getDay();
  if (d >= today || dow === 0 || dow === 6 || isMockHoliday(d)) return null;
  if (d.getDate() === 7) return "leave" as const; // one sample leave day per month
  return SAMPLE_DAYS[d.getDate() % SAMPLE_DAYS.length];
}

const checkbox = (k: string) => `<input type = 'checkbox' name ='${k}' value = '${k}'>`;

function weeklyBundle(employeeNo: string, start: Date): WeeklyTimeCardBundle {
  const emp = findEmployee(employeeNo);
  const today = startOfToday();
  const end =
    start.getDate() === 1
      ? new Date(start.getFullYear(), start.getMonth(), 15)
      : lastDayOfMonth(start.getFullYear(), start.getMonth());

  const rows: WeeklyTimeCardRow[] = [];
  const totals = { normalHPay: 0, normalOT: 0, sundayHPay: 0, sundayOT: 0, holidayHPay: 0, holidayOT: 0, declaredHPay: 0, declaredOT: 0 };

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dow = d.getDay();
    const sample = sampleFor(d, today);
    const row: WeeklyTimeCardRow = {
      serviceNumber: emp.USERNAME,
      dateValue: toDmySlash(d),
      date: toYmdSlash(d),
      job: "",
      inTime: "",
      outTime: "",
      duration: "",
      normalHPay: "",
      normalOT: "",
      sundayHPay: "",
      sundayOT: dow === 0 ? "0" : "",
      holidayHPay: "",
      holidayOT: isMockHoliday(d) && dow !== 0 ? "0" : "",
      declaredHPay: "",
      declaredOT: "",
      A: checkbox("A"),
      B: checkbox("B"),
      C: checkbox("C"),
      D: checkbox("D"),
      E: checkbox("E"),
      Remarks: sample === "leave" ? " Annual leaves" : "",
      TotalOTHrs: "",
    };
    if (sample && sample !== "leave") {
      row.inTime = sample.inTime;
      row.outTime = sample.outTime;
      row.duration = sample.duration;
      row.normalOT = sample.ot;
      totals.normalOT += Number(sample.ot || 0);
    }
    if (dow === 0) row.backgroundCss = "sunday-background";
    else if (isMockHoliday(d)) row.backgroundCss = "holiday-background";
    else if (dow === 6) row.backgroundCss = "saturday-background";
    rows.push(row);
  }

  const t = (n: number) => `<td class='text-right-padding-0'>${n}</td>`;
  // Same markup as the original server, including its malformed second row.
  const lastRowHtml =
    "<tr><td colspan='2' class='text-center'>Total</td><td></td><td></td><td></td>" +
    t(totals.normalHPay) + t(totals.normalOT) + t(totals.sundayHPay) + t(totals.sundayOT) +
    t(totals.holidayHPay) + t(totals.holidayOT) + t(totals.declaredHPay) + t(totals.declaredOT) +
    "<td></td><td></td><td></td><td></td><td></td><td></td></tr>\r\n" +
    "                                <tr><td colspan = '2' class='text-center'>Calculated OT payment</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td<td></td<td></td><td></td><td></td><td></td><td></td></tr>";

  const label = (text: string) =>
    `<div class='col-md-4 pad-dash'><label readonly class='labelClass'>${text}</label></div>`;
  const userHtml =
    "<div class='row mar-bottom-4'>" +
    label(`Name : ${emp.nameWithInitials}`) +
    label(`Designation : ${emp.DESIGNATION}`) +
    label(`Staff No : ${emp.USERNAME}`) +
    label(`Cost Center : ${emp.costCentre}`) +
    label(`From: ${toYmdSlash(start)} To: ${toYmdSlash(end)}`) +
    "</div>";

  return {
    userHtml,
    tableData: rows,
    lastRowHtml,
    signatureData: { AC: "", EE: "", ES: "", LC: "" },
  };
}

const ROSTER_CODES = ["D", "D/N/SB", "-"];

function rosterBundle(req: DutyRosterRequest): AmsResult<DutyRosterBundle> {
  const empty = "<div class='col-md-12'><table class='table table-responsive table-roster' id='tableRosterDetails'><thead>";
  const start = new Date(req.startDate.replace(/\//g, "-") + "T00:00:00");
  const end = new Date(req.endDate.replace(/\//g, "-") + "T00:00:00");
  const staff = MOCK_EMPLOYEES.filter((e) => e.locationId === req.location);
  if (staff.length === 0 || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return fail({ tableData: empty }, "No employees available for roster.", "Please check with system administrator. Thank you.");
  }

  const days: Date[] = [];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) days.push(new Date(d));
  const cls = (d: Date) =>
    d.getDay() === 6 ? "saturday-background" : d.getDay() === 0 ? "sunday-background" : isMockHoliday(d) ? "holiday-background" : "";

  let html =
    "<div class='col-md-12'><table class='table table-responsive table-roster' id='tableRosterDetails'><thead> <tr>" +
    "<th  rowspan='2' class = 'd-none'>Service No</th><th  rowspan='2'>No</th><th  rowspan='2'>Employee</th>";
  html += days.map((d) => `<th class='${cls(d)} text-center' >${SHORT_DAY_NAMES[d.getDay()]}</th>`).join("");
  html += "</tr> <tr>";
  html += days.map((d) => `<th class='${cls(d)} text-center' >${pad2(d.getDate())}</th>`).join("");
  html += "</tr></thead><tbody>";

  const groups = new Map<string, MockEmployee[]>();
  staff.forEach((e) => groups.set(e.DESIGNATION, [...(groups.get(e.DESIGNATION) ?? []), e]));
  let no = 0;
  groups.forEach((members, designation) => {
    html += `<tr><td class='text-left holiday-background' colspan='33'>${designation}</td></tr><tr> </tr>`;
    members.forEach((e, i) => {
      no += 1;
      html += `<tr><td class = 'd-none'>${e.USERNAME}</td><td>${no}</td><td>${e.nameWithInitials}</td>`;
      html += days
        .map((d, j) => `<td  class='${cls(d)} text-center' >${ROSTER_CODES[(i + j) % ROSTER_CODES.length]}</td>`)
        .join("");
      html += " </tr>";
    });
  });
  html += "</tbody></table></div>";
  return ok({ tableData: html });
}

function otBundle(req: OverTimeRequest): OverTimeBundle {
  const emp = findEmployee(req.employeeNumber);
  const first = new Date(req.StartDate.replace(/\//g, "-") + "T00:00:00");
  const from = new Date(first.getFullYear(), first.getMonth(), 16);
  const to = new Date(first.getFullYear(), first.getMonth() + 1, 15);
  const today = startOfToday();

  const rows: OverTimeRow[] = [];
  let total = 0;
  let workingDays = 0;
  for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
    const sample = sampleFor(d, today);
    const row: OverTimeRow = {
      serviceNumber: emp.USERNAME,
      dateValue: toDmySlash(d),
      date: toYmdSlash(d),
      job: "",
      inTime: "",
      outTime: "",
      othrs: "0",
      reason: "",
    };
    if (sample && sample !== "leave") {
      row.inTime = sample.inTime;
      row.outTime = sample.outTime;
      row.duration = sample.duration;
      row.othrs = sample.ot || "0";
      total += Number(sample.ot || 0);
      workingDays += 1;
    }
    rows.push(row);
  }

  const tableSumData =
    `<tr><td class='text-center' colspan = '3'>Total</td><td class = 'text-center'>${total}</td><td></td></tr>` +
    `<tr><td class='text-center' colspan = '3'>Working Days</td><td class = 'text-center'>${workingDays}</td><td></td></tr></tbody></table>`;

  // Same layout as the original declaration block, with a placeholder approving officer.
  const bottomDetails =
    "<div class='row'>\r\n                                        <div class='col-md-12 dash-inner main-nav-border'>" +
    `<p>I would like to request payment for my ${total} hours of overtime mentioned above.</p>\r\n` +
    "                                               <br><p>---------------------------------</p>\r\n" +
    "                                            <p>Applicant's signature</p>\r\n                                            <hr>\r\n" +
    `                                            <p>I recommend the overtime of the above named officer/employee up to ${total} hours for payment.</p>\r\n` +
    "                                          <br><p>---------------------------------</p>\r\n" +
    "                                            <p>Electricity Superintendent (Narammala/Giriulla/Alavwa) Chief Control Coordinator</p>\r\n" +
    "                                            <hr>\r\n" +
    "                                            <p>District Electrical Engineer (Narammala)<br>has checked and I certify that no previous payments have been made for this.</p>\r\n" +
    "                                              <br><p>---------------------------------</p>\r\n" +
    "                                            <p>Subject Clerk</p>\r\n                                            <hr>\r\n" +
    "                                            <p>I approve the payment of the subject clerk.</p>\r\n" +
    "                                             <br><p>---------------------------------</p>\r\n" +
    "                                            <p>Engineer (Mock Approving Officer)<br>Area office (Narammala)</p></div></div>";

  return { tableData: rows, tableSumData, bottomDetails };
}

export class MockReportsApi implements ReportsApi {
  getSessionUser() {
    return delay(MOCK_SESSION);
  }

  usersRequested() {
    return delay(ok<ReportUser[]>(MOCK_EMPLOYEES.map(({ USERNAME, CALLING_NAME, DESIGNATION }) => ({ USERNAME, CALLING_NAME, DESIGNATION }))));
  }

  loadUserData() {
    // The original only returns the logged-in user here.
    const me = MOCK_EMPLOYEES[0];
    return delay(ok<ReportUser[]>([{ USERNAME: me.USERNAME, CALLING_NAME: me.CALLING_NAME, DESIGNATION: me.DESIGNATION }]));
  }

  loadLocations() {
    return delay(ok(MOCK_LOCATIONS));
  }

  weeklyDataRequested(req: WeeklyTimeCardRequest) {
    const start = parseMdy(req.StartDate);
    if (!start) {
      return delay(
        fail<WeeklyTimeCardBundle>(
          { userHtml: "", tableData: [], lastRowHtml: "", signatureData: { AC: "AA", EE: "AA", ES: "AA", LC: "AA" } },
          "Invalid date.",
          "Please check with system administrator. Thank you.",
        ),
      );
    }
    return delay(ok(weeklyBundle(req.employeeNumber, start)));
  }

  rosterDataRequested(req: DutyRosterRequest) {
    return delay(rosterBundle(req));
  }

  otDataRequested(req: OverTimeRequest) {
    return delay(ok(otBundle(req)));
  }
}
