"use client";

// Attendance/leavemanagement: a user's leave balance, leave requests and utilization, and the
// "Apply leave" dialog.
import { useEffect, useRef, useState } from "react";
import BootstrapDatepicker from "@/components/legacy/BootstrapDatepicker";
import BootstrapModal from "@/components/legacy/BootstrapModal";
import BootstrapSelect, { type SelectOption } from "@/components/legacy/BootstrapSelect";
import BootstrapTimepicker from "@/components/legacy/BootstrapTimepicker";
import LegacyDataTable, { type LegacyColumn } from "@/components/legacy/LegacyDataTable";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import ServerHtml from "@/components/legacy/ServerHtml";
import { pad2, toYmdSlash } from "@/lib/dates";
import { amsPost, documentUrl } from "@/services/ams/client";
import type { AmsResult } from "@/types/ams";

interface LeaveRequest {
  BASIC_DATA_ID: string;
  STATUS_DATA_ID: string;
  REFERENCE_NUMBER: string;
  REQUEST_TYPE: string;
  REQUESTER_F: string;
  CREATED_DTM: string;
  ASSIGNER_F: string;
  STATUS: string;
  HISTORY: string;
  CANCEL: string;
}

interface LeaveUtilization {
  LEAVE_TYPE_ID: string;
  EMPLOYEE_NUMBER: string;
  DURATION: string;
  LEAVE_TYPE: string;
  ELIGIBLE_COUNT: string;
  UTILIZED_COUNT: string;
  REMAINING_COUNT: string;
  DETAILS: string;
}

interface Person {
  USERNAME: string;
  CALLING_NAME: string;
  DESIGNATION: string;
}

interface LeaveType {
  LEAVE_TYPE_ID: string;
  LEAVE_TYPE: string;
}

interface LeaveReason {
  LEAVE_REASON_ID: string;
  LEAVE_REASON: string;
}

const REPORT_NAME = "Leave request list";

const hiddenUnlessNA = (cellData: string) => (cellData !== "N/A" ? "d-none" : undefined);
const userDetail = (cellData: string) => (cellData.includes("-") ? "user-detail-data" : undefined);

// The page's header has one more cell than the columns option.
const REQUEST_COLUMNS: LegacyColumn<LeaveRequest>[] = [
  { title: "Basic data Id", thClassName: "d-none", data: (r) => r.BASIC_DATA_ID, cellClass: hiddenUnlessNA },
  { title: "Status data Id", thClassName: "d-none", data: (r) => r.STATUS_DATA_ID, cellClass: hiddenUnlessNA },
  { title: "Reference", data: (r) => r.REFERENCE_NUMBER },
  { title: "Request category", data: (r) => r.REQUEST_TYPE },
  { title: "Requester", data: (r) => r.REQUESTER_F, cellClass: userDetail },
  { title: "Requested on", data: (r) => r.CREATED_DTM },
  { title: "Assign to", data: (r) => r.ASSIGNER_F, cellClass: userDetail },
  { title: "Current status", data: (r) => r.STATUS },
  { title: "", data: (r) => r.HISTORY, cellClass: (d) => (d !== "N/A" ? "icon-history-data" : undefined) },
  {
    title: "",
    data: (r) => r.CANCEL,
    cellClass: (d, r) => (d !== "N/A" && r.STATUS === "Approved" ? "icon-cancel-data" : undefined),
  },
];
const REQUEST_EXTRA_HEADERS = [""];

const UTILIZATION_COLUMNS: LegacyColumn<LeaveUtilization>[] = [
  { title: "Leave type Id", thClassName: "d-none", data: (r) => r.LEAVE_TYPE_ID, cellClass: hiddenUnlessNA },
  { title: "Employee Number", data: (r) => r.EMPLOYEE_NUMBER },
  { title: "Duration / Period", data: (r) => r.DURATION },
  { title: "Leave Type", data: (r) => r.LEAVE_TYPE },
  { title: "Eligible Amount", data: (r) => r.ELIGIBLE_COUNT },
  { title: "Utilized Amount", data: (r) => r.UTILIZED_COUNT },
  { title: "Remaining Amount", data: (r) => r.REMAINING_COUNT },
  { title: "", data: (r) => r.DETAILS, cellClass: (d) => (d !== "N/A" ? "icon-detail-data" : undefined) },
];

type ModalName = "modalHistory" | "modalRequestDetails" | "modalUserDetails" | "modalAddElement";
type ServerModal = Exclude<ModalName, "modalAddElement">;

/** The dialog's inputs that the leave duration shows, hides or locks. */
type Field = "fromDate" | "toDate" | "fromTime" | "toTime" | "coveredDate";

interface LeaveForm {
  fromDate: string;
  toDate: string;
  fromTime: string;
  toTime: string;
  coveredDate: string;
  hidden: Record<Field, boolean>;
  /** DisableEnableElements; undefined until the page first calls it on the input. */
  disabled: { toDate?: boolean; toTime?: boolean };
}

const INITIAL_FORM: LeaveForm = {
  fromDate: "",
  toDate: "",
  fromTime: "",
  toTime: "",
  coveredDate: "",
  hidden: { fromDate: false, toDate: false, fromTime: false, toTime: false, coveredDate: true },
  disabled: {},
};

const HALF_DAYS = ["first-half", "second-half"];
const TWO_DAYS = ["1.5-ffh", "1.5-shf", "2-days"];
const MATERNITY = ["4", "5", "6"];

const dimmed = (disabled: boolean | undefined) => (disabled === undefined ? undefined : { opacity: disabled ? 0.5 : 1 });
const people = (list: Person[]): SelectOption[] =>
  list.map((p) => ({ value: p.USERNAME, text: `${p.USERNAME}-${p.CALLING_NAME}`, subtext: p.DESIGNATION }));

const inputValue = (scope: Element | null | undefined, selector: string) =>
  scope?.querySelector<HTMLInputElement>(selector)?.value ?? "";

export default function Leaves() {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();

  const [users, setUsers] = useState<SelectOption[]>([]);
  const [user, setUser] = useState<string | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [leaveHtml, setLeaveHtml] = useState("");
  const [requests, setRequests] = useState<LeaveRequest[] | null>(null);
  const [requestsKey, setRequestsKey] = useState(0);
  const [utilization, setUtilization] = useState<LeaveUtilization[] | null>(null);
  const [utilizationKey, setUtilizationKey] = useState(0);

  const [leaveTypes, setLeaveTypes] = useState<SelectOption[]>([]);
  const [leaveType, setLeaveType] = useState<string | null>(null);
  const [subTypes, setSubTypes] = useState<SelectOption[]>([]);
  const [subType, setSubType] = useState<string | null>(null);
  const [reasons, setReasons] = useState<SelectOption[]>([]);
  const [reason, setReason] = useState<string | null>(null);
  const [coveringUsers, setCoveringUsers] = useState<SelectOption[]>([]);
  const [coveringUser, setCoveringUser] = useState<string | null>(null);
  const [remarks, setRemarks] = useState("");
  const [form, setForm] = useState<LeaveForm>(INITIAL_FORM);
  const [eligibilityHtml, setEligibilityHtml] = useState("");
  const [submitEnabled, setSubmitEnabled] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [modalHtml, setModalHtml] = useState<Record<ServerModal, string>>({
    modalHistory: "",
    modalRequestDetails: "",
    modalUserDetails: "",
  });
  const [openModal, setOpenModal] = useState<ModalName | null>(null);

  // Handlers that finish after an AMS call read the dialog as it is then.
  const formRef = useRef(form);
  const selectsRef = useRef({ leaveType, subType });
  useEffect(() => {
    formRef.current = form;
    selectsRef.current = { leaveType, subType };
  });

  // $(document).ready: the dates depend on today, so they're set in the browser.
  useEffect(() => {
    const d = new Date();
    const today = toYmdSlash(d);
    /* eslint-disable react-hooks/set-state-in-effect -- today's date is only known in the browser */
    setStartDate(toYmdSlash(new Date(d.getFullYear(), d.getMonth(), 1)));
    setEndDate(today);
    setForm((f) => ({ ...f, fromDate: today, toDate: today, coveredDate: today }));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const errorAlert = (result: AmsResult<unknown>) =>
    sweetAlert({ title: "Error", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
  const loadErrorAlert = (result: AmsResult<unknown>) =>
    sweetAlert({ title: "Error !", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
  const modalErrorAlert = (result: AmsResult<unknown>) =>
    sweetAlert({ title: "Error !", text: `${result.errorShow} , ${result.errorMessage}`, type: "error" });

  function showModal(name: ServerModal, html: string) {
    setModalHtml((current) => ({ ...current, [name]: html }));
    setOpenModal(name);
  }

  // View balance: three calls, as the original makes them.
  async function viewData() {
    const employeeNumber = user;
    const range = { startDate, endDate };
    const count = ajax(
      amsPost<Record<string, string>>("Attendance/LeaveCountRequested", {
        employeeNumber,
        StartDate: range.startDate,
        EndDate: range.endDate,
      }),
    ).then((result) => {
      if (result.isSuccess) setLeaveHtml(result.dataBundle.LEAVE_HTML ?? "");
      else return errorAlert(result);
    });
    const requestList = ajax(
      amsPost<LeaveRequest[]>("Process/PendingSelfTasksRequested", {
        employeeNumber,
        requestTypeIdList: "3",
        StartDate: range.startDate,
        EndDate: range.endDate,
      }),
    ).then((result) => {
      if (!result.isSuccess) return errorAlert(result);
      setRequests(result.dataBundle);
      setRequestsKey((k) => k + 1);
    });
    const utilizationList = ajax(
      amsPost<LeaveUtilization[]>("Attendance/LeaveUtilizationRequested", {
        employeeNumber,
        startDate: range.startDate,
        endDate: range.endDate,
      }),
    ).then((result) => {
      if (!result.isSuccess) return errorAlert(result);
      setUtilization(result.dataBundle);
      setUtilizationKey((k) => k + 1);
    });
    await Promise.all([count, requestList, utilizationList]);
  }

  async function loadSubordinates() {
    const result = await ajax(amsPost<Person[]>("Process/AllSubordinatesRequested", {}));
    if (!result.isSuccess) return loadErrorAlert(result);
    const options = people(result.dataBundle);
    setUsers(options);
    // A select without a title shows its first option once options are added.
    setUser(options[0]?.value ?? null);
  }

  // ---- Apply leave dialog ----

  /** The from date's changeDate handler. */
  function fromDateChanged(fromDate: string, sub: string | null, type: string | null) {
    let toDate: string | null = null;
    if (sub && [...HALF_DAYS, "short-leave"].includes(sub)) {
      toDate = fromDate;
    } else if (sub && TWO_DAYS.includes(sub)) {
      const next = new Date(fromDate);
      next.setDate(next.getDate() + 1);
      toDate = `${next.getFullYear()}/${pad2(next.getMonth() + 1)}/${pad2(next.getDate())}`;
    }
    if (type === "8" || type === "13") toDate = fromDate;
    if (toDate !== null) {
      const value = toDate;
      setForm((f) => ({ ...f, toDate: value }));
    }
    if (type && MATERNITY.includes(type)) maternityClosingDate(type, fromDate);
    setSubmitEnabled(false);
  }

  async function maternityClosingDate(leaveTypeId: string, fromDate: string) {
    const result = await ajax(amsPost<string>("Attendance/MaternityClosingDateRequested", { leaveTypeId, fromDate }));
    if (result.isSuccess) setForm((f) => ({ ...f, toDate: result.dataBundle }));
    else await loadErrorAlert(result);
  }

  async function calculateTimeDuration(sub: string, fromDate: string) {
    const result = await ajax(
      amsPost<Record<string, string>>("Attendance/CalculateTimeDuration", { subType: sub, fromDate, toDate: fromDate }),
    );
    if (!result.isSuccess) return loadErrorAlert(result);
    setForm((f) => {
      const next = { ...f };
      for (const key in result.dataBundle) {
        if (key === "fromTime") next.fromTime = result.dataBundle[key];
        else next.toTime = result.dataBundle[key];
      }
      return next;
    });
  }

  /** The leave duration's change handler. */
  function subTypeChanged(sub: string | null, type: string | null) {
    const f = formRef.current;
    const show = (field: Field, visible: boolean) => ({ [field]: !visible });
    if (sub === "full-day") {
      let hidden = {
        ...f.hidden,
        ...show("fromDate", true),
        ...show("toDate", true),
        ...show("fromTime", false),
        ...show("toTime", false),
        ...show("coveredDate", false),
      };
      let toDateDisabled = false;
      if (type === "8" || (type && MATERNITY.includes(type))) {
        toDateDisabled = true;
      } else if (type === "13") {
        hidden = { ...hidden, ...show("coveredDate", true), ...show("toDate", false) };
      }
      setForm({
        ...f,
        fromTime: "00:00:01",
        toTime: "23:59:59",
        hidden,
        disabled: { ...f.disabled, toDate: toDateDisabled },
      });
      fromDateChanged(f.fromDate, sub, type);
    } else if (sub && HALF_DAYS.includes(sub)) {
      setForm({
        ...f,
        hidden: { ...f.hidden, ...show("fromDate", true), ...show("toDate", true), ...show("fromTime", false), ...show("toTime", false) },
        disabled: { toDate: true, toTime: true },
      });
      fromDateChanged(f.fromDate, sub, type);
      calculateTimeDuration(sub, f.fromDate);
    } else if (sub === "short-leave") {
      setForm({
        ...f,
        fromTime: "08:30:00",
        toTime: "10:00:00",
        hidden: { ...f.hidden, ...show("fromDate", true), ...show("toDate", false), ...show("fromTime", true), ...show("toTime", true) },
        disabled: { toDate: true, toTime: true },
      });
      fromDateChanged(f.fromDate, sub, type);
    } else if (sub && TWO_DAYS.includes(sub)) {
      setForm({
        ...f,
        hidden: { ...f.hidden, ...show("fromDate", true), ...show("toDate", true), ...show("fromTime", false), ...show("toTime", false) },
        disabled: { ...f.disabled, toDate: true },
      });
      fromDateChanged(f.fromDate, sub, type);
    }
    setSubmitEnabled(false);
  }

  async function updateSubType(type: string | null) {
    setSubTypes([]);
    setSubType(null);
    const result = await ajax(
      amsPost<Record<string, string>>("Attendance/SubTypesForLeaveTypeRequested", { leaveTypeId: type }),
    );
    if (!result.isSuccess) return loadErrorAlert(result);
    const options = Object.entries(result.dataBundle).map(([value, text]) => ({ value, text }));
    const first = options[0]?.value ?? null;
    setSubTypes(options);
    setSubType(first);
    subTypeChanged(first, type);
  }

  function leaveTypeChanged(type: string | null) {
    setLeaveType(type);
    updateSubType(type);
    setSubmitEnabled(false);
  }

  async function loadLeaveTypes() {
    const result = await ajax(amsPost<LeaveType[]>("Attendance/EligibleLeaveTypeRequested", {}));
    if (!result.isSuccess) return loadErrorAlert(result);
    const options = result.dataBundle.map((t) => ({ value: t.LEAVE_TYPE_ID, text: t.LEAVE_TYPE }));
    setLeaveTypes(options);
    leaveTypeChanged(options[0]?.value ?? null);
  }

  async function loadReasons() {
    const result = await ajax(amsPost<LeaveReason[]>("Attendance/AllLeaveReasonsRequested", {}));
    if (!result.isSuccess) return loadErrorAlert(result);
    const options = result.dataBundle.map((r) => ({ value: r.LEAVE_REASON_ID, text: r.LEAVE_REASON }));
    setReasons(options);
    setReason(options[0]?.value ?? null);
  }

  async function loadCoveringUsers() {
    const result = await ajax(amsPost<Person[]>("Attendance/CoveringUpOfficerRequested", {}));
    if (!result.isSuccess) return loadErrorAlert(result);
    const options = people(result.dataBundle);
    setCoveringUsers(options);
    setCoveringUser(options[0]?.value ?? null);
  }

  /** The from time's dp.change handler. */
  function fromTimePicked(value: string) {
    if (selectsRef.current.subType === "short-leave") {
      const picked = new Date(2000, 1, 1, Number(value.split(":")[0]), Number(value.split(":")[1]), 0, 0);
      picked.setHours(picked.getHours() + 1);
      picked.setMinutes(picked.getMinutes() + 30);
      const toTime = `${pad2(picked.getHours())}:${pad2(picked.getMinutes())}:${pad2(picked.getSeconds())}`;
      setForm((f) => ({ ...f, toTime, fromTime: `${value}:00` }));
    }
    setSubmitEnabled(false);
  }

  /** CreateLeaveRequestDic */
  function leaveRequest() {
    const f = formRef.current;
    const covering = coveringUsers.find((o) => o.value === coveringUser);
    const fileCount = fileRef.current?.files?.length === 1 ? "1" : "0";
    return {
      LEAVE_TYPE_ID: leaveType,
      SUB_TYPE: subType,
      LEAVE_SUB_TYPE: subType,
      FROM_DATE: f.fromDate,
      TO_DATE: f.toDate,
      FROM_TIME: f.fromTime,
      TO_TIME: f.toTime,
      FROM_DTM: `${f.fromDate} ${f.fromTime}`,
      TO_DTM: `${f.toDate} ${f.toTime}`,
      LEAVE_REASON: reason,
      LEAVE_REASON_ID: reason,
      COVERING_UP_NUMBER: coveringUser,
      COVERING_UP_NAME: covering?.text ?? "",
      COVERED_DTM: leaveType === "13" ? f.coveredDate : "",
      REMARKS: remarks,
      FILE_COUNT: fileCount,
    };
  }

  function leaveRequestForm() {
    const data = new FormData();
    const files = fileRef.current?.files;
    if (files?.length === 1) data.append("supportingDocument", files[0]);
    data.append("leaveRequestDic", JSON.stringify(leaveRequest()));
    return data;
  }

  async function checkEligibility() {
    const result = await ajax(amsPost<string>("Attendance/LeaveInputEligibilityRequested", leaveRequestForm()));
    if (!result.isSuccess) return errorAlert(result);
    setEligibilityHtml(result.dataBundle);
    setSubmitEnabled(!result.dataBundle.includes("fail-color"));
  }

  async function submit() {
    const result = await ajax(amsPost("Attendance/LeaveRequestSubmitted", leaveRequestForm()));
    if (result.isSuccess) {
      await sweetAlert({ title: "Success", text: "Leave Added Sucessfully", type: "success" });
    } else {
      await errorAlert(result);
    }
    window.location.reload();
  }

  // ---- Table and dialog clicks ----

  async function requestHistory(statusDataId: string, basicDataId: string) {
    const result = await ajax(amsPost<string>("Process/RequestHistoryRequested", { statusDataId, basicDataId }));
    if (result.isSuccess) showModal("modalHistory", result.dataBundle);
    else await modalErrorAlert(result);
  }

  async function cancelLeave(statusDataId: string, basicDataId: string) {
    const confirmed = await sweetAlert({
      title: "Are you sure?",
      text: "you want to cancel the approved leave",
      type: "warning",
      showCancelButton: true,
      confirmButtonColor: "#DD6B55",
      confirmButtonText: "Yes",
      cancelButtonText: "No",
      dismissible: true,
    });
    if (!confirmed) return;
    const result = await ajax(amsPost("Attendance/LeaveCancelRequested", { statusDataId, basicDataId }));
    if (result.isSuccess) {
      await sweetAlert({ title: "Success", text: "Leave cancellation Requsted Sucessfully", type: "success" });
    } else {
      await errorAlert(result);
    }
    window.location.reload();
  }

  async function leaveDetails(leaveTypeId: string, employeeNumber: string, duration: string) {
    const result = await ajax(
      amsPost<string>("Attendance/LeaveDetailsRequested", { leaveTypeId, employeeNumber, duration }),
    );
    if (result.isSuccess) showModal("modalRequestDetails", result.dataBundle);
    else await modalErrorAlert(result);
  }

  async function userData(username: string) {
    const result = await ajax(amsPost<string>("Process/UserDataRequested", { username }));
    if (result.isSuccess) showModal("modalUserDetails", result.dataBundle);
    else await modalErrorAlert(result);
  }

  function onRequestClick(row: LeaveRequest, cell: HTMLTableCellElement) {
    if (cell.classList.contains("icon-history-data")) requestHistory(row.STATUS_DATA_ID, row.BASIC_DATA_ID);
    else if (cell.classList.contains("icon-cancel-data")) cancelLeave(row.STATUS_DATA_ID, row.BASIC_DATA_ID);
  }

  function onUtilizationClick(row: LeaveUtilization, cell: HTMLTableCellElement) {
    if (cell.classList.contains("icon-detail-data")) leaveDetails(row.LEAVE_TYPE_ID, row.EMPLOYEE_NUMBER, row.DURATION);
  }

  // $(document).on('click', ...): user names and document links, also inside the dialogs.
  const handlers = useRef({ userData, sweetAlert });
  useEffect(() => {
    handlers.current = { userData, sweetAlert };
  });
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const user = target?.closest?.<HTMLElement>(".user-detail-data");
      if (user) handlers.current.userData((user.textContent ?? "").split("-")[0]);
      const link = target?.closest?.<HTMLElement>(".viewDocument, .downloadDocument");
      if (!link) return;
      const documentPath = inputValue(link.parentElement, "#modalUpdateDocumentPath");
      if (documentPath === "") {
        handlers.current.sweetAlert({ title: "Error !", text: "No Document Attached", type: "error" });
      } else if (link.classList.contains("viewDocument")) {
        window.open(documentUrl("Process/DocumentPdfRequested", documentPath), "_blank");
      } else {
        window.location.href = documentUrl("Process/DocumentDownloadRequested", documentPath);
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  const closeModal = () => setOpenModal(null);
  const fieldClass = (field: Field, extra = "") =>
    `col-md-4 pad-form-data${form.hidden[field] ? " d-none" : ""}${extra}`;

  return (
    <>
      <div className="row">
        <div className="col-md-12 pad-main">
          <div className="row">
            <div className="col-md-12 card-sec">
              <div className="row mar-dash">
                <div className="col-md-12 pad-dash">
                  <div className="row">
                    <div className="col-md-12 dash-inner main-nav-border">
                      <div className="row">
                        <div className="col-md-12">
                          <h5>LEAVE MANAGEMENT</h5>
                        </div>
                      </div>
                      <hr className="mar-hr" />
                      <div className="row mar-bottom-4">
                        <div className="col-md-3 pad-dash">
                          <BootstrapSelect
                            id="optionUsers"
                            options={users}
                            value={user}
                            onChange={setUser}
                            onShow={() => {
                              if (users.length === 0) loadSubordinates();
                            }}
                          />
                        </div>
                        <div className="col-md-2 pad-dash">
                          <BootstrapDatepicker
                            readOnly
                            className="form-control datepicker"
                            id="inputStartDate"
                            placeholder="Start"
                            format="yyyy/mm/dd"
                            value={startDate}
                            onChange={setStartDate}
                          />
                        </div>
                        <div className="col-md-2 pad-dash">
                          <BootstrapDatepicker
                            readOnly
                            className="form-control datepicker"
                            id="inputEndDate"
                            placeholder="End"
                            format="yyyy/mm/dd"
                            value={endDate}
                            onChange={setEndDate}
                          />
                        </div>
                        <div className="col-md-2 pad-dash">
                          <button type="button" id="buttonViewData" className="btn btn-outline-success w-100" onClick={viewData}>
                            View balance
                          </button>
                        </div>
                        <div className="col-md-2 pad-dash">
                          <button
                            type="button"
                            id="buttonCreateNew"
                            className="btn btn-outline-info w-100"
                            onClick={() => setOpenModal("modalAddElement")}
                          >
                            Add leave
                          </button>
                        </div>
                      </div>
                      <ServerHtml id="divLeaveHtml" className="row" html={leaveHtml} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="row">
            <div className="col-md-12 card-sec">
              <div className="row mar-dash">
                <div className="col-md-12 pad-dash">
                  <div className="row">
                    <div className="col-md-12 dash-inner main-nav-border">
                      <LegacyDataTable
                        id="tableMain"
                        className="table table-codensed"
                        columns={REQUEST_COLUMNS}
                        extraHeaders={REQUEST_EXTRA_HEADERS}
                        rows={requests}
                        initKey={requestsKey}
                        reportName={REPORT_NAME}
                        onCellClick={onRequestClick}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="row">
            <div className="col-md-12 card-sec">
              <div className="row mar-dash">
                <div className="col-md-12 pad-dash">
                  <div className="row">
                    <div className="col-md-12 dash-inner main-nav-border">
                      <LegacyDataTable
                        id="tableLeaveData"
                        className="table table-codensed"
                        columns={UTILIZATION_COLUMNS}
                        rows={utilization}
                        initKey={utilizationKey}
                        reportName={REPORT_NAME}
                        onCellClick={onUtilizationClick}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <BootstrapModal
        id="modalHistory"
        labelledBy="modalHistoryLabel"
        html={modalHtml.modalHistory}
        open={openModal === "modalHistory"}
        onClose={closeModal}
      />
      <BootstrapModal
        id="modalRequestDetails"
        labelledBy="modalRequestDetailLabel"
        html={modalHtml.modalRequestDetails}
        open={openModal === "modalRequestDetails"}
        onClose={closeModal}
      />
      <BootstrapModal
        id="modalUserDetails"
        labelledBy="modalUserDetailsLabel"
        html={modalHtml.modalUserDetails}
        open={openModal === "modalUserDetails"}
        onClose={closeModal}
      />
      <BootstrapModal
        id="modalAddElement"
        labelledBy="modalRequestDetailsLabel"
        open={openModal === "modalAddElement"}
        onClose={closeModal}
      >
        <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
          <div className="modal-content min-height-70 min-width-70">
            <div className="modal-header modal-header-success">
              <h5 className="modal-title">Apply leave</h5>
              <button type="button" className="close" data-dismiss="modal" aria-label="Close">
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <div className="modal-body min-height-70">
              <div className="row">
                <div className="col-md-12">
                  <div className="row">
                    <div className="col-md-4 pad-form-data">
                      <div className="form-group">
                        <label htmlFor="optionLeaveType">Leave category</label>
                        <BootstrapSelect
                          id="optionLeaveType"
                          options={leaveTypes}
                          value={leaveType}
                          onChange={leaveTypeChanged}
                          onShow={() => {
                            if (leaveTypes.length === 0) loadLeaveTypes();
                          }}
                          selectClassName="form-control selectpicker show-tick"
                        />
                      </div>
                    </div>
                    <div className="col-md-4 pad-form-data">
                      <div className="form-group">
                        <label htmlFor="inputLeaveDate">Leave duration</label>
                        <BootstrapSelect
                          id="optionSubType"
                          options={subTypes}
                          value={subType}
                          onChange={(value) => {
                            setSubType(value);
                            subTypeChanged(value, leaveType);
                          }}
                          liveSearch={false}
                          selectClassName="form-control selectpicker show-tick"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <hr />
              <div className="row">
                <div className="col-md-12">
                  <div className="row">
                    <div className={fieldClass("fromDate")}>
                      <div className="form-group">
                        <label htmlFor="inputFromDate">From date</label>
                        <BootstrapDatepicker
                          readOnly
                          className="form-control datepicker"
                          id="inputFromDate"
                          placeholder="Start"
                          format="yyyy/mm/dd"
                          value={form.fromDate}
                          onChange={(value) => {
                            setForm((f) => ({ ...f, fromDate: value }));
                            fromDateChanged(value, subType, leaveType);
                          }}
                        />
                      </div>
                    </div>
                    <div className={fieldClass("toDate")}>
                      <div className="form-group">
                        <label htmlFor="inputToDate">To date</label>
                        <BootstrapDatepicker
                          readOnly
                          className="form-control datepicker"
                          id="inputToDate"
                          placeholder="End"
                          format="yyyy/mm/dd"
                          disabled={form.disabled.toDate}
                          style={dimmed(form.disabled.toDate)}
                          value={form.toDate}
                          onChange={(value) => setForm((f) => ({ ...f, toDate: value }))}
                        />
                      </div>
                    </div>
                    <div className={fieldClass("fromTime")}>
                      <div className="form-group">
                        <label htmlFor="inputFromTime">From time</label>
                        <BootstrapTimepicker
                          readOnly
                          className="form-control timepicker"
                          id="inputFromTime"
                          placeholder="Start"
                          value={form.fromTime}
                          onChange={(value) => setForm((f) => ({ ...f, fromTime: value }))}
                          onDateChange={fromTimePicked}
                        />
                      </div>
                    </div>
                    <div className={fieldClass("toTime")}>
                      <div className="form-group">
                        <label htmlFor="inputToTime">To time</label>
                        <BootstrapTimepicker
                          readOnly
                          className="form-control timepicker"
                          id="inputToTime"
                          placeholder="End"
                          disabled={form.disabled.toTime}
                          style={dimmed(form.disabled.toTime)}
                          value={form.toTime}
                          onChange={(value) => setForm((f) => ({ ...f, toTime: value }))}
                        />
                      </div>
                    </div>
                    <div className={fieldClass("coveredDate", " red-color")}>
                      <div className="form-group">
                        <label htmlFor="inputCoveredDate">Covered date</label>
                        <BootstrapDatepicker
                          readOnly
                          className="form-control datepicker"
                          id="inputCoveredDate"
                          placeholder="End"
                          format="yyyy/mm/dd"
                          value={form.coveredDate}
                          onChange={(value) => setForm((f) => ({ ...f, coveredDate: value }))}
                        />
                      </div>
                    </div>
                    <div className="col-md-4 pad-form-data">
                      <div className="form-group">
                        <label htmlFor="optionLeaveReason">Leave Reason</label>
                        <BootstrapSelect
                          id="optionLeaveReason"
                          options={reasons}
                          value={reason}
                          onChange={setReason}
                          onShow={() => {
                            if (reasons.length === 0) loadReasons();
                          }}
                          dropupAuto={false}
                          selectClassName="form-control selectpicker show-tick"
                        />
                      </div>
                    </div>
                    <div className="col-md-4 pad-form-data">
                      <div className="form-group">
                        <label htmlFor="optionCoveringUpUser">Covering up (if available)</label>
                        <BootstrapSelect
                          id="optionCoveringUpUser"
                          options={coveringUsers}
                          value={coveringUser}
                          onChange={setCoveringUser}
                          onShow={() => {
                            if (coveringUsers.length === 0) loadCoveringUsers();
                          }}
                          selectClassName="form-control selectpicker show-tick"
                        />
                      </div>
                    </div>
                    <div className="col-md-4 pad-form-data">
                      <div className="form-group">
                        <label htmlFor="inputSupportingDocumetn">Supporting document (if required)</label>
                        <input type="file" id="inputSupportingDocumetn" ref={fileRef} />
                      </div>
                    </div>
                    <div className="col-md-4 pad-form-data">
                      <div className="form-group">
                        <label htmlFor="inputRemarks">Remarks</label>
                        <textarea
                          id="inputRemarks"
                          rows={3}
                          className="form-control"
                          value={remarks}
                          onChange={(e) => setRemarks(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="row">
                    <div className="col-md-12 pad-dash">
                      <ServerHtml id="eligibilityDiv" className="row" html={eligibilityHtml} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button id="buttonCheckEligibility" className="btn btn-outline-info" onClick={checkEligibility}>
                Check Eligibility
              </button>
              <button
                id="buttonSubmit"
                className="btn btn-outline-success"
                data-dismiss="modal"
                disabled={!submitEnabled}
                style={dimmed(!submitEnabled)}
                onClick={submit}
              >
                Submit
              </button>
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
