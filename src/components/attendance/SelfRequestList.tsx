"use client";

// The upper half that the movement and work-on-holiday request pages share: the user, period,
// "View Data" and "Add New" bar, the user's own requests of one type, and the history and user
// dialogs those requests open.
import { useEffect, useRef, useState, type ReactNode } from "react";
import BootstrapDatepicker from "@/components/legacy/BootstrapDatepicker";
import BootstrapModal from "@/components/legacy/BootstrapModal";
import BootstrapSelect, { type SelectOption } from "@/components/legacy/BootstrapSelect";
import LegacyDataTable, { type LegacyColumn } from "@/components/legacy/LegacyDataTable";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import { toYmdSlash } from "@/lib/dates";
import { amsPost } from "@/services/ams/client";
import type { AmsResult } from "@/types/ams";

interface SelfRequest {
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

export interface Person {
  USERNAME: string;
  CALLING_NAME: string;
  DESIGNATION: string;
}

export const people = (list: Person[]): SelectOption[] =>
  list.map((p) => ({ value: p.USERNAME, text: `${p.USERNAME}-${p.CALLING_NAME}`, subtext: p.DESIGNATION }));

const REPORT_NAME = "Pending tasks list";

const hiddenUnlessNA = (cellData: string) => (cellData !== "N/A" ? "d-none" : undefined);
const userDetail = (cellData: string) => (cellData.includes("-") ? "user-detail-data" : undefined);

const COLUMNS: LegacyColumn<SelfRequest>[] = [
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

type ServerModal = "modalHistory" | "modalUserDetails";

interface Props {
  heading: string;
  /** requestTypeIdList for the list, and requestTypeId for a request's details. */
  requestTypeId: string;
  /** The work-on-holiday pages' calendars close when a day is picked. */
  autoclose?: boolean;
  onCreateNew: () => void;
  /** The page's own "Add New" dialog, written before the history and user dialogs. */
  addDialog: ReactNode;
  /** Dialogs the page writes after them. */
  children?: ReactNode;
}

export default function SelfRequestList({ heading, requestTypeId, autoclose = false, onCreateNew, addDialog, children }: Props) {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();

  const [users, setUsers] = useState<SelectOption[]>([]);
  const [user, setUser] = useState<string | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [requests, setRequests] = useState<SelfRequest[] | null>(null);
  const [requestsKey, setRequestsKey] = useState(0);
  const [modalHtml, setModalHtml] = useState<Record<ServerModal, string>>({ modalHistory: "", modalUserDetails: "" });
  const [openModal, setOpenModal] = useState<ServerModal | null>(null);

  useEffect(() => {
    const d = new Date();
    /* eslint-disable react-hooks/set-state-in-effect -- today's date is only known in the browser */
    setStartDate(toYmdSlash(new Date(d.getFullYear(), d.getMonth(), 1)));
    setEndDate(toYmdSlash(d));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const modalErrorAlert = (result: AmsResult<unknown>) =>
    sweetAlert({ title: "Error !", text: `${result.errorShow} , ${result.errorMessage}`, type: "error" });

  function showModal(name: ServerModal, html: string) {
    setModalHtml((current) => ({ ...current, [name]: html }));
    setOpenModal(name);
  }

  async function loadSubordinates() {
    const result = await ajax(amsPost<Person[]>("Process/AllSubordinatesRequested", {}));
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error !", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
      return;
    }
    const options = people(result.dataBundle);
    setUsers(options);
    setUser(options[0]?.value ?? null);
  }

  async function viewData() {
    const result = await ajax(
      amsPost<SelfRequest[]>("Process/PendingSelfTasksRequested", {
        employeeNumber: user,
        requestTypeIdList: requestTypeId,
        StartDate: startDate,
        EndDate: endDate,
      }),
    );
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
      return;
    }
    setRequests(result.dataBundle);
    setRequestsKey((k) => k + 1);
  }

  async function requestDetails(basicDataId: string) {
    const result = await ajax(amsPost<string>("Process/EmployeeRequestDetailsRequested", { requestTypeId, basicDataId }));
    if (result.isSuccess) showModal("modalHistory", result.dataBundle);
    else await modalErrorAlert(result);
  }

  async function requestHistory(statusDataId: string, basicDataId: string) {
    const result = await ajax(amsPost<string>("Process/RequestHistoryRequested", { statusDataId, basicDataId }));
    if (result.isSuccess) showModal("modalHistory", result.dataBundle);
    else await modalErrorAlert(result);
  }

  async function userData(username: string) {
    const result = await ajax(amsPost<string>("Process/UserDataRequested", { username }));
    if (result.isSuccess) showModal("modalUserDetails", result.dataBundle);
    else await modalErrorAlert(result);
  }

  function onCellClick(row: SelfRequest, cell: HTMLTableCellElement) {
    if (cell.classList.contains("icon-detail-data")) requestDetails(row.BASIC_DATA_ID);
    else if (cell.classList.contains("icon-history-data")) requestHistory(row.STATUS_DATA_ID, row.BASIC_DATA_ID);
  }

  // $(document).on('click', '.user-detail-data', ...)
  const userDataRef = useRef(userData);
  useEffect(() => {
    userDataRef.current = userData;
  });
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const cell = (event.target as HTMLElement | null)?.closest?.<HTMLElement>(".user-detail-data");
      if (cell) userDataRef.current((cell.textContent ?? "").split("-")[0]);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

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
                          <h5>{heading}</h5>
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
                            autoclose={autoclose}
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
                            autoclose={autoclose}
                            value={endDate}
                            onChange={setEndDate}
                          />
                        </div>
                        <div className="col-md-2 pad-dash">
                          <button type="button" id="buttonViewData" className="btn btn-outline-success w-100" onClick={viewData}>
                            View Data
                          </button>
                        </div>
                        <div className="col-md-2 pad-dash">
                          <button type="button" id="buttonCreateNew" className="btn btn-outline-info w-100" onClick={onCreateNew}>
                            Add New
                          </button>
                        </div>
                      </div>
                      <div className="row" id="divLeaveHtml"></div>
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
                        rows={requests}
                        initKey={requestsKey}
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
      {addDialog}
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
      {children}
    </>
  );
}
