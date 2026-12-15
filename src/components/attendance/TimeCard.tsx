"use client";

// Attendance/viewattendance and Attendance/submitattendance: the same page, with two checks that
// differ (see `variant`).
import { useEffect, useState, type MouseEvent } from "react";
import BootstrapModal from "@/components/legacy/BootstrapModal";
import BootstrapSelect, { type SelectOption } from "@/components/legacy/BootstrapSelect";
import LegacyDataTable, { type LegacyColumn } from "@/components/legacy/LegacyDataTable";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import MonthPicker from "@/components/legacy/MonthPicker";
import ServerHtml from "@/components/legacy/ServerHtml";
import { pad2 } from "@/lib/dates";
import { amsErrorText, amsPost, fetchSessionUser } from "@/services/ams/client";
import type { AmsResult } from "@/types/ams";
import { hiddenCell as hidden, monthRange, OptionModal, REPORT_NAME, TimeCardLegend, type TimeCardRow } from "./timeCardShared";

interface AttendanceData {
  userHtml: string;
  submitEligibilityDic: Record<string, string>;
  tableData: TimeCardRow[];
  holidayHtml: string;
  attendanceConfigurationHtml: string;
}

interface Subordinate {
  USERNAME: string;
  CALLING_NAME: string;
  DESIGNATION: string;
}

interface SubmissionStatus {
  timePeriod: string;
  status: string;
}

type ModalName = "optionModal" | "modalSwipe" | "modalMoreInformation";

const COLUMNS: LegacyColumn<TimeCardRow>[] = [
  { title: "Service Number", thClassName: "d-none", data: (r) => r.serviceNumber, cellClass: hidden },
  { title: "Date value", thClassName: "d-none", data: (r) => r.dateValue, cellClass: hidden },
  { title: "Date", data: (r) => r.date, cellClass: (_, r) => r.dateCss || undefined },
  { title: "Day", data: (r) => r.dayOfTheWeek },
  { title: "Category", data: (r) => r.job },
  { title: "Job No", data: (r) => r.jobText },
  { title: "IN Time", data: (r) => r.inTime, cellClass: (_, r) => r.inCss || undefined },
  { title: "Out Time", data: (r) => r.outTime, cellClass: (_, r) => r.outCss || undefined },
  { title: "Hours", data: (r) => r.duration },
  { title: "Leave Applied", data: (r) => r.remarks },
  { title: "Shift", data: (r) => r.shift },
  { title: "", data: (r) => r.swipesOption, cellClass: () => "icon-update-data" },
  { title: "", data: (r) => r.swipesHistory, cellClass: () => "icon-history-data" },
  { title: "", thClassName: "d-none", data: (r) => r.inRemarks, cellClass: hidden },
  { title: "", thClassName: "d-none", data: (r) => r.outRemarks, cellClass: hidden },
  { title: "", thClassName: "d-none", data: (r) => r.remarksDetails, cellClass: hidden },
];

const swipeTable = () => document.getElementById("swipeTable") as HTMLTableElement | null;

/** createJobCategoryList: the table rows of the days in the period, by their position. */
function jobCategoryList(period: string) {
  const table = swipeTable();
  const [sDate, eDate] = period.split("to").map((p) => p.trim());
  const first = parseInt(sDate.split("/")[2].trim(), 10);
  const last = eDate.split("/")[2].trim();
  const list: Record<string, string>[] = [];
  if (!table) return list;
  for (let i = first; i <= Number(last); i++) {
    const cells = table.rows[i].cells;
    list.push({
      DATE: cells[2].innerText,
      JOB_CATEGORY_ID: (cells[4].childNodes[0] as HTMLSelectElement).value,
      JOB_NO: (cells[5].childNodes[0] as HTMLInputElement).value,
      IN_TIME: cells[6].innerText,
      OUT_TIME: cells[7].innerText,
    });
  }
  return list;
}

/** CreateTempSaveList: every row with a job category picked. */
function tempSaveList() {
  const table = swipeTable();
  const list: Record<string, string>[] = [];
  if (!table) return list;
  for (let i = 1; i < table.rows.length; i++) {
    const cells = table.rows[i].cells;
    const category = (cells[4]?.childNodes[0] as HTMLSelectElement | undefined)?.value;
    if (category !== undefined && category !== "" && category !== "N/A") {
      list.push({
        TIMECARD_DTM: cells[2].innerText,
        JOB_CATEGORY: category,
        JOB_NO: (cells[5].childNodes[0] as HTMLInputElement).value,
        EMPLOYEE_NUMBER: cells[0].innerText,
      });
    }
  }
  return list;
}

/** swipeTable.rows[1].cells[0].innerText, when the table has a row. */
function firstRowEmployee(): string | null {
  const table = swipeTable();
  return table && table.rows.length > 1 ? table.rows[1].cells[0].innerText : null;
}

interface Props {
  /**
   * "view" (viewattendance) lets only the signed-in user submit or save their own time card;
   * "submit" (submitattendance) allows it for the employee whose table is shown.
   */
  variant: "view" | "submit";
}

export default function TimeCard({ variant }: Props) {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();

  const [loggedUserName, setLoggedUserName] = useState("");
  const [users, setUsers] = useState<SelectOption[]>([]);
  const [user, setUser] = useState<string | null>(null);
  const [month, setMonth] = useState("");
  const [submissionTypes, setSubmissionTypes] = useState<SelectOption[]>([]);
  const [submissionType, setSubmissionType] = useState<string | null>(null);
  const [submissionTypesEnabled, setSubmissionTypesEnabled] = useState(false);
  const [submitEnabled, setSubmitEnabled] = useState(false);
  const [saveEnabled, setSaveEnabled] = useState(false);
  const [dropDownError, setDropDownError] = useState("");
  const [eligibility, setEligibility] = useState<Record<string, string>>({});

  const [rows, setRows] = useState<TimeCardRow[] | null>(null);
  const [initKey, setInitKey] = useState(0);
  const [sideHtml, setSideHtml] = useState({ configuration: "", user: "", holiday: "" });

  const [openModal, setOpenModal] = useState<ModalName | null>(null);
  const [swipeHtml, setSwipeHtml] = useState("");
  const [moreInformation, setMoreInformation] = useState("");

  // $(document).ready: this month, and the session user for the hidden loggedUserName field.
  useEffect(() => {
    const d = new Date();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- today's month is only known in the browser
    setMonth(`${pad2(d.getMonth() + 1)}/${d.getFullYear()}`);
    let alive = true;
    fetchSessionUser().then((u) => alive && setLoggedUserName(u.username));
    return () => {
      alive = false;
    };
  }, []);

  const loadErrorAlert = (result: AmsResult<unknown>) =>
    sweetAlert({ title: "Error !", text: amsErrorText(result), type: "error" });

  /** ValidateSaveForLaterButton, given the employee in the table's first row. */
  function validateSaveForLater(username: string | null, tableEmployee: string | null) {
    const allowed =
      variant === "view"
        ? loggedUserName === username && tableEmployee === loggedUserName
        : tableEmployee !== null && tableEmployee === username;
    setSaveEnabled(allowed);
  }

  /** ValidateSubmitButton, for the picked period and its status. */
  function validateSubmit(period: string | null, options: SelectOption[]) {
    const status = options.find((o) => o.value === period)?.subtext;
    if (variant === "view" && loggedUserName !== user) {
      setSubmitEnabled(false);
      setDropDownError("You only can submit your timecard.");
    } else if (period === null || eligibility[period] !== "true") {
      setSubmitEnabled(false);
      setDropDownError("Timecard is not completed.");
    } else if (status === "Not Submitted") {
      setSubmitEnabled(true);
      setDropDownError("");
    } else {
      setSubmitEnabled(false);
      setDropDownError("Timecard is already processing.");
    }
  }

  // RemoveDropdown: a new month or employee needs its periods loaded again.
  function removeDropdown() {
    setSubmissionTypes([]);
    setSubmissionType(null);
    setSubmitEnabled(false);
    setSubmissionTypesEnabled(false);
  }

  async function viewData() {
    setSubmissionTypesEnabled(false);
    const { startDate, endDate } = monthRange(month);
    const result = await ajax(
      amsPost<AttendanceData>("Attendance/AttendaceDataRequested", {
        employeeNumber: user,
        startDate,
        endDate,
        view: "false",
        monthYear: month,
      }),
    );
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error", text: amsErrorText(result), type: "error" });
      return;
    }
    const data = result.dataBundle;
    setSideHtml({
      configuration: data.attendanceConfigurationHtml,
      user: data.userHtml,
      holiday: data.holidayHtml,
    });
    setRows(data.tableData);
    setInitKey((k) => k + 1);
    // The new table is ordered by its first column, the employee number, which every row shares.
    validateSaveForLater(user, data.tableData.length > 0 ? data.tableData[0].serviceNumber : "No data available in table");
    setEligibility(data.submitEligibilityDic);
    setSubmissionTypesEnabled(true);
    setDropDownError("");
  }

  async function loadSubordinates() {
    const result = await ajax(amsPost<Subordinate[]>("Process/AllSubordinatesRequested", {}));
    if (!result.isSuccess) return loadErrorAlert(result);
    const options = result.dataBundle.map((u) => ({
      value: u.USERNAME,
      text: `${u.USERNAME}-${u.CALLING_NAME}`,
      subtext: u.DESIGNATION,
    }));
    setUsers(options);
    // A select without a title shows its first option once options are added.
    const first = options[0]?.value ?? null;
    setUser(first);
    setDropDownError("");
    validateSaveForLater(first, firstRowEmployee());
  }

  async function loadSubmissionStatus() {
    const { startDate, endDate } = monthRange(month);
    const result = await ajax(
      amsPost<SubmissionStatus[]>("Attendance/SubmissionStatusRequested", { employeeNumber: user, startDate, endDate }),
    );
    if (!result.isSuccess) return loadErrorAlert(result);
    const options = result.dataBundle.map((s) => ({ value: s.timePeriod, text: s.timePeriod, subtext: s.status }));
    setSubmissionTypes(options);
    const first = options[0]?.value ?? null;
    setSubmissionType(first);
    validateSubmit(first, options);
  }

  async function submitData() {
    if (!submissionType) return;
    const [startDate, endDate] = submissionType.split("to").map((p) => p.trim());
    const result = await ajax(
      amsPost("Attendance/TimecardAttendanceSubmitted", {
        employeeNumber: user,
        startDate,
        endDate,
        JobCategoryList: jobCategoryList(submissionType),
      }),
    );
    if (result.isSuccess) {
      await sweetAlert({ title: "Success!", text: "Request Was Successfully Created..!!", type: "success" });
      window.location.reload();
    } else {
      await sweetAlert({ title: "Error", text: amsErrorText(result), type: "error" });
    }
  }

  async function saveForLater() {
    const result = await ajax(
      amsPost("Attendance/TimecardTemporarySaveRequested", { tempSaveList: tempSaveList(), monthYear: month }),
    );
    if (result.isSuccess) {
      await sweetAlert({ title: "Success!", text: "Data successfully created..!!", type: "success" });
      window.location.reload();
    } else {
      await sweetAlert({ title: "Error", text: amsErrorText(result), type: "error" });
    }
  }

  async function swipeDetails(serviceNumber: string, date: string) {
    const result = await ajax(amsPost<string>("Attendance/SwipeDetailsRequested", { serviceNumber, date }));
    if (result.isSuccess) {
      setSwipeHtml(result.dataBundle);
      setOpenModal("modalSwipe");
    } else {
      await sweetAlert({ title: "Error !", text: `${result.errorShow} , ${result.errorMessage}`, type: "error" });
    }
  }

  function showMoreInformation(text: string) {
    setMoreInformation(text);
    setOpenModal("modalMoreInformation");
  }

  function onCellClick(row: TimeCardRow, cell: HTMLTableCellElement, event: MouseEvent<HTMLTableCellElement>) {
    const target = event.target as HTMLElement;
    if (target.closest(".viewoptions")) setOpenModal("optionModal");
    if (target.closest(".viewHistory")) swipeDetails(row.serviceNumber, row.dateValue);
    const remarksColumn = cell.cellIndex === 6 ? row.inRemarks : cell.cellIndex === 7 ? row.outRemarks : null;
    const classes = cell.classList;
    if ((classes.contains("late-background") || classes.contains("not-swiped-background")) && remarksColumn !== null) {
      showMoreInformation(remarksColumn);
    }
    if (classes.contains("pending-background")) showMoreInformation("Timecard data is pending with Approval");
    if (classes.contains("approved-background")) showMoreInformation("Timecard data has approved");
    if (classes.contains("reject-background")) showMoreInformation("No Timecard data has been submit for Approval");
  }

  const closeModal = () => setOpenModal(null);
  const disabledStyle = (enabled: boolean) => (enabled ? undefined : { opacity: 0.5 });

  return (
    <>
      <div className="row">
        <div className="col-md-12 pad-main">
          <div className="row">
            <input
              id="loggedUserName"
              name="loggedUserName"
              type="text"
              className="form-control input-md"
              value={loggedUserName}
              readOnly
              hidden
            />
            <div className="col-md-12 card-sec">
              <div className="row mar-dash">
                <div className="col-md-12 pad-dash">
                  <div className="row">
                    <div className="col-md-12 dash-inner main-nav-border">
                      <div className="row">
                        <div className="col-md-3 pad-dash">
                          <BootstrapSelect
                            id="optionUsers"
                            options={users}
                            value={user}
                            onChange={(value) => {
                              setUser(value);
                              removeDropdown();
                              validateSaveForLater(value, firstRowEmployee());
                            }}
                            onShow={() => {
                              if (users.length === 0) loadSubordinates();
                            }}
                          />
                        </div>
                        <div className="col-md-2 pad-dash">
                          <MonthPicker
                            type="text"
                            readOnly
                            className="form-control month-year-input"
                            id="inputMonth"
                            placeholder="Month"
                            value={month}
                            onChange={(value) => {
                              setMonth(value);
                              removeDropdown();
                            }}
                          />
                        </div>
                        <div className="col-md-2 pad-dash">
                          <button type="button" id="buttonViewData" className="btn btn-outline-success w-100" onClick={viewData}>
                            View Attendance
                          </button>
                        </div>
                        <div className="col-md-3 pad-dash">
                          <BootstrapSelect
                            id="optionSubmissionTypes"
                            options={submissionTypes}
                            value={submissionType}
                            disabled={!submissionTypesEnabled}
                            onChange={(value) => {
                              setSubmissionType(value);
                              validateSubmit(value, submissionTypes);
                            }}
                            onShow={() => {
                              if (submissionTypes.length === 0) loadSubmissionStatus();
                            }}
                          />
                          <span className="red-color font-12" id="spanDropDownError">
                            {dropDownError}
                          </span>
                        </div>
                        <div className="col-md-2 pad-dash">
                          <button
                            type="button"
                            id="buttonSubmitData"
                            className="btn btn-outline-warning w-100"
                            disabled={!submitEnabled}
                            style={disabledStyle(submitEnabled)}
                            onClick={submitData}
                          >
                            Submit TimeCard
                          </button>
                        </div>
                        <div className="col-md-2 pad-dash">
                          <button
                            type="button"
                            id="buttonSaveForLater"
                            className="btn btn-outline-info w-100"
                            disabled={!saveEnabled}
                            style={disabledStyle(saveEnabled)}
                            onClick={saveForLater}
                          >
                            Save for Later
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="row">
        <div className="col-md-12 pad-main">
          <div className="row">
            <div className="col-md-9 pad-dash">
              <div className="row mar-dash">
                <div className="col-md-12 card-sec">
                  <div className="col-md-12 dash-inner main-nav-border right-border-1 top-border-1">
                    <div className="row pad-main">
                      <div className="col-md-12">
                        <LegacyDataTable
                          id="swipeTable"
                          className="table table-bordered zero-padding-table table-responsive w-100"
                          columns={COLUMNS}
                          rows={rows}
                          initKey={initKey}
                          reportName={REPORT_NAME}
                          pageLength={50}
                          rowClass={(r) => r.backgroundCss || undefined}
                          onCellClick={onCellClick}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="col-md-3 pad-dash">
              <ServerHtml
                id="divAttendanceConfiguration"
                className="row card-sec dash-inner main-nav-border"
                html={sideHtml.configuration}
              />
              <ServerHtml id="divUser" className="row card-sec dash-inner main-nav-border" html={sideHtml.user} />
              <ServerHtml id="divHoliday" className="row card-sec dash-inner main-nav-border" html={sideHtml.holiday} />
            </div>
          </div>
        </div>
      </div>
      <TimeCardLegend />
      <div id="divModal">
        <div className="modal fade" id="modalUserDetails" tabIndex={-1} aria-labelledby="modalUserDetailsLabel" aria-hidden="true" />
      </div>
      <OptionModal open={openModal === "optionModal"} onClose={closeModal} />
      <BootstrapModal
        id="modalSwipe"
        labelledBy="modalSwipeLabel"
        html={swipeHtml}
        open={openModal === "modalSwipe"}
        onClose={closeModal}
      />
      <BootstrapModal
        id="modalMoreInformation"
        labelledBy="modalMoreInformationLabel"
        open={openModal === "modalMoreInformation"}
        onClose={closeModal}
      >
        <div className="modal-dialog modal-md modal-dialog-centered modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header modal-header-success">
              <h5 className="modal-title">More Information</h5>
              <button type="button" className="close" data-dismiss="modal" aria-label="Close">
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <div className="modal-body min-height-40">
              <div className="row">
                <div className="col-md-12 pad-dash text-left">
                  <h6 className="text-left" id="headerMoreInformation">
                    {moreInformation}
                  </h6>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline-danger" data-dismiss="modal">
                Cancel
              </button>
            </div>
          </div>
        </div>
      </BootstrapModal>
    </>
  );
}
