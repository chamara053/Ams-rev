"use client";

// Configuration/edituser ("Edit my profile"): the user's account edit requests, and the form
// that sends a new one for the signed-in user.
import { useEffect, useRef, useState } from "react";
import { EmployeeFormSections, useEmployeeForm, type EmployeeInitialData, type NotificationRow } from "@/components/configuration/EmployeeForm";
import BootstrapDatepicker from "@/components/legacy/BootstrapDatepicker";
import BootstrapModal from "@/components/legacy/BootstrapModal";
import BootstrapSelect, { type SelectOption } from "@/components/legacy/BootstrapSelect";
import LegacyDataTable, { type LegacyColumn } from "@/components/legacy/LegacyDataTable";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import { toYmdSlash } from "@/lib/dates";
import { amsPost } from "@/services/ams/client";
import type { AmsResult } from "@/types/ams";

interface EditRequest {
  BASIC_DATA_ID: string;
  STATUS_DATA_ID: string;
  REFERENCE_NUMBER: string;
  REQUEST_TYPE: string;
  REQUESTER_F: string;
  CREATED_DTM: string;
  ASSIGNER_F: string;
  STATUS: string;
  DETAILS: string;
  HISTORY: string;
}

interface Subordinate {
  USERNAME: string;
  CALLING_NAME: string;
  DESIGNATION: string;
}
/** The account edit request type, the only one this page lists. */
const ACCOUNT_EDIT_REQUEST = "11";
const REPORT_NAME = "Edit request list";

const hiddenUnlessNA = (cellData: string) => (cellData !== "N/A" ? "d-none" : undefined);
const userDetail = (cellData: string) => (cellData.includes("-") ? "user-detail-data" : undefined);

const COLUMNS: LegacyColumn<EditRequest>[] = [
  { title: "Basic data Id", thClassName: "d-none", data: (r) => r.BASIC_DATA_ID, cellClass: hiddenUnlessNA },
  { title: "Status data Id", thClassName: "d-none", data: (r) => r.STATUS_DATA_ID, cellClass: hiddenUnlessNA },
  { title: "Reference", data: (r) => r.REFERENCE_NUMBER },
  { title: "Request category", data: (r) => r.REQUEST_TYPE },
  { title: "Requester", data: (r) => r.REQUESTER_F, cellClass: userDetail },
  { title: "Requested on", data: (r) => r.CREATED_DTM },
  { title: "Assign to", data: (r) => r.ASSIGNER_F, cellClass: userDetail },
  { title: "Current status", data: (r) => r.STATUS },
  { title: "", data: (r) => r.DETAILS, cellClass: (d) => (d !== "N/A" ? "icon-detail-data" : undefined) },
  { title: "", data: (r) => r.HISTORY, cellClass: (d) => (d !== "N/A" ? "icon-history-data" : undefined) },
];

const NOTIFICATIONS: NotificationRow[] = [
  ["1", "Account request"],
  ["2", "Attendance request"],
  ["3", "Leave request"],
  ["4", "Pre Work on holiday request"],
  ["5", "Pre movement request"],
  ["6", "Roster request"],
  ["7", "Movement closure request"],
  ["8", "Post Work on holiday request"],
  ["9", "TimeCard request"],
  ["10", "Leave cancel request"],
  ["11", "Account edit request"],
];

type ModalName = "modalAddElement" | "modalHistory" | "modalUserDetails";

/** The original fills both dates when the page loads: the 1st of this month, and today. */
function initialDates() {
  const d = new Date();
  return { start: toYmdSlash(new Date(d.getFullYear(), d.getMonth(), 1)), end: toYmdSlash(d) };
}

export default function EditProfile() {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();

  const [users, setUsers] = useState<SelectOption[]>([]);
  const [user, setUser] = useState<string | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [rows, setRows] = useState<EditRequest[] | null>(null);
  const [initKey, setInitKey] = useState(0);

  const [openModal, setOpenModal] = useState<ModalName | null>(null);
  const [modalHtml, setModalHtml] = useState({ modalHistory: "", modalUserDetails: "" });

  const employee = useEmployeeForm();

  // $(document).ready: the dates depend on today, so they're set in the browser.
  useEffect(() => {
    const { start, end } = initialDates();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- today's date is only known in the browser
    setStartDate(start);
    setEndDate(end);
  }, []);

  const errorAlert = (result: AmsResult<unknown>) =>
    sweetAlert({ title: "Error !", text: `${result.errorShow} , ${result.errorMessage}`, type: "error" });

  function showModal(name: "modalHistory" | "modalUserDetails", html: string) {
    setModalHtml((current) => ({ ...current, [name]: html }));
    setOpenModal(name);
  }

  async function loadSubordinates() {
    const result = await ajax(amsPost<Subordinate[]>("Process/AllSubordinatesRequested", {}));
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error !", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
      return;
    }
    const options = result.dataBundle.map((u) => ({
      value: u.USERNAME,
      text: `${u.USERNAME}-${u.CALLING_NAME}`,
      subtext: u.DESIGNATION,
    }));
    setUsers(options);
    // A single select shows its first option once it has options.
    setUser(options[0]?.value ?? null);
  }

  async function viewData() {
    const result = await ajax(
      amsPost<EditRequest[]>("Process/PendingSelfTasksRequested", {
        employeeNumber: user,
        requestTypeIdList: ACCOUNT_EDIT_REQUEST,
        StartDate: startDate,
        EndDate: endDate,
      }),
    );
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
      return;
    }
    setRows(result.dataBundle);
    setInitKey((k) => k + 1);
  }

  // Both the details and the history open in modalHistory, as on the original.
  async function requestDetails(basicDataId: string) {
    const result = await ajax(
      amsPost<string>("Process/EmployeeRequestDetailsRequested", { requestTypeId: ACCOUNT_EDIT_REQUEST, basicDataId }),
    );
    if (result.isSuccess) showModal("modalHistory", result.dataBundle);
    else await errorAlert(result);
  }

  async function requestHistory(statusDataId: string, basicDataId: string) {
    const result = await ajax(amsPost<string>("Process/RequestHistoryRequested", { statusDataId, basicDataId }));
    if (result.isSuccess) showModal("modalHistory", result.dataBundle);
    else await errorAlert(result);
  }

  async function userData(username: string) {
    const result = await ajax(amsPost<string>("Process/UserDataRequested", { username }));
    if (result.isSuccess) showModal("modalUserDetails", result.dataBundle);
    else await errorAlert(result);
  }

  function onCellClick(_row: EditRequest, cell: HTMLTableCellElement) {
    const tr = cell.parentElement as HTMLTableRowElement;
    if (cell.classList.contains("icon-detail-data")) requestDetails(tr.cells[0].innerText);
    else if (cell.classList.contains("icon-history-data")) requestHistory(tr.cells[1].innerText, tr.cells[0].innerText);
  }

  // $(document).on('click', '.user-detail-data'): also inside the modals.
  const handlers = useRef({ userData });
  useEffect(() => {
    handlers.current = { userData };
  });
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const user = (event.target as HTMLElement | null)?.closest?.<HTMLElement>(".user-detail-data");
      if (user) handlers.current.userData((user.textContent ?? "").split("-")[0]);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  async function editProfile() {
    const result = await ajax(amsPost<EmployeeInitialData>("Configuration/EditUserInitialDataRequested", {}));
    if (!result.isSuccess) return errorAlert(result);
    employee.fill(result.dataBundle);
    setOpenModal("modalAddElement");
  }

  async function submit() {
    setOpenModal(null);
    const result = await ajax(amsPost<unknown>("Configuration/EditUserAccountRequested", employee.formData(NOTIFICATIONS)));
    if (result.isSuccess) {
      await sweetAlert({ title: "Successfully added.", text: "Request has been added successfully", type: "success" });
    } else {
      await sweetAlert({ title: "Error", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
    }
    window.location.reload();
  }

  const closeModal = () => setOpenModal(null);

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
                          <h5>Edit my profile</h5>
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
                            type="text"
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
                            type="text"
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
                            View Profile
                          </button>
                        </div>
                        <div className="col-md-2 pad-dash">
                          <button type="button" id="buttonCreateNew" className="btn btn-outline-info w-100" onClick={editProfile}>
                            Edit Profile
                          </button>
                        </div>
                      </div>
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
                        columns={COLUMNS}
                        rows={rows}
                        initKey={initKey}
                        reportName={REPORT_NAME}
                        onCellClick={onCellClick}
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
          <div className="modal-content">
            <div className="modal-header modal-header-success">
              <h5 className="modal-title">Edit Profile</h5>
              <button type="button" className="close" data-dismiss="modal" aria-label="Close">
                <span aria-hidden="true">&times;</span>
              </button>
            </div>
            <div className="modal-body min-height-40 input-body">
              <div className="row">
                <div className="col-md-12 card-sec">
                  <h4>Register Employee</h4>
                  <div className="col-md-12 pad-form-data">
                    <div className="row mar-form-data">
                      <EmployeeFormSections
                        form={employee.view}
                        notificationRows={NOTIFICATIONS}
                        notificationColumn="col-md-10"
                        notificationKeyClasses
                        visible={false}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <div className="col-md-12 pad-form-data">
                <div className="text-right">
                  <h6 className="red-color">Do not use &apos; or &quot; characters in the inputs</h6>
                </div>
              </div>
              <button id="buttonSubmit" className="btn btn-outline-success" onClick={submit}>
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
