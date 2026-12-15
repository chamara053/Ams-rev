"use client";

// Main/mytasks: requests the signed-in user and their subordinates made.
import { useEffect, useRef, useState } from "react";
import BootstrapDatepicker from "@/components/legacy/BootstrapDatepicker";
import BootstrapModal from "@/components/legacy/BootstrapModal";
import BootstrapMultiSelect, { type SelectGroup } from "@/components/legacy/BootstrapMultiSelect";
import LegacyDataTable, { type LegacyColumn } from "@/components/legacy/LegacyDataTable";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import { toYmdSlash } from "@/lib/dates";
import { amsPost, documentUrl } from "@/services/ams/client";
import type { AmsResult } from "@/types/ams";

interface MyTask {
  BASIC_DATA_ID: string;
  STATUS_DATA_ID: string;
  REFERENCE_NUMBER: string;
  REQUEST_TYPE: string;
  REQUESTER_F: string;
  CREATED_DTM: string;
  ASSIGNER_F: string;
  STATUS: string;
  HISTORY: string;
  DETAIL: string;
}

interface Subordinate {
  USERNAME: string;
  CALLING_NAME: string;
  DESIGNATION: string;
}

interface RequestType {
  REQUEST_TYPE: string;
  REQUEST_TYPE_ID: string;
}

interface Status {
  STATUS: string;
  STATUS_ID: string;
}

const REPORT_NAME = "My tasks list";

const optionCount = (groups: SelectGroup[]) => groups.reduce((n, g) => n + g.options.length, 0);

const hiddenUnlessNA = (cellData: string) => (cellData !== "N/A" ? "d-none" : undefined);
const userDetail = (cellData: string) => (cellData.includes("-") ? "user-detail-data" : undefined);

const COLUMNS: LegacyColumn<MyTask>[] = [
  { title: "Basic data Id", thClassName: "d-none", data: (r) => r.BASIC_DATA_ID, cellClass: hiddenUnlessNA },
  { title: "Status data Id", thClassName: "d-none", data: (r) => r.STATUS_DATA_ID, cellClass: hiddenUnlessNA },
  { title: "Reference", data: (r) => r.REFERENCE_NUMBER },
  { title: "Request category", data: (r) => r.REQUEST_TYPE },
  { title: "Requester", data: (r) => r.REQUESTER_F, cellClass: userDetail },
  { title: "Requested on", data: (r) => r.CREATED_DTM },
  { title: "Assign to", data: (r) => r.ASSIGNER_F, cellClass: userDetail },
  { title: "Current status", data: (r) => r.STATUS },
  { title: "", data: (r) => r.HISTORY, cellClass: (d) => (d !== "N/A" ? "icon-history-data" : undefined) },
  { title: "", data: (r) => r.DETAIL, cellClass: (d) => (d !== "N/A" ? "icon-detail-data" : undefined) },
];

type ModalName = "modalRequestDetails" | "modalHistory" | "modalUserDetails";

const inputValue = (scope: Element | null | undefined, selector: string) =>
  scope?.querySelector<HTMLInputElement>(selector)?.value ?? "";

/** The original fills both dates when the page loads: the 1st of this month, and today. */
function initialDates() {
  const d = new Date();
  return { start: toYmdSlash(new Date(d.getFullYear(), d.getMonth(), 1)), end: toYmdSlash(d) };
}

export default function MyTasks() {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();

  const [users, setUsers] = useState<SelectGroup[]>([]);
  const [requestTypes, setRequestTypes] = useState<SelectGroup[]>([]);
  const [statuses, setStatuses] = useState<SelectGroup[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [rows, setRows] = useState<MyTask[] | null>(null);
  const [initKey, setInitKey] = useState(0);

  const [modalHtml, setModalHtml] = useState<Record<ModalName, string>>({
    modalRequestDetails: "",
    modalHistory: "",
    modalUserDetails: "",
  });
  const [openModal, setOpenModal] = useState<ModalName | null>(null);

  // $(document).ready: the dates depend on today, so they're set in the browser.
  useEffect(() => {
    const { start, end } = initialDates();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- today's date is only known in the browser
    setStartDate(start);
    setEndDate(end);
  }, []);

  // .val() of a multiple select: the selected values in option order.
  const inOptionOrder = (groups: SelectGroup[], selected: string[]) =>
    groups.flatMap((g) => g.options.map((o) => o.value)).filter((v) => selected.includes(v));

  const errorAlert = (result: AmsResult<unknown>) =>
    sweetAlert({ title: "Error !", text: `${result.errorShow} , ${result.errorMessage}`, type: "error" });
  const loadErrorAlert = (result: AmsResult<unknown>) =>
    sweetAlert({ title: "Error !", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });

  function showModal(name: ModalName, html: string) {
    setModalHtml((current) => ({ ...current, [name]: html }));
    setOpenModal(name);
  }

  async function viewData() {
    const result = await ajax(
      amsPost<MyTask[]>("Main/MyTasksRequested", {
        requestTypeIdList: inOptionOrder(requestTypes, selectedTypes),
        userList: inOptionOrder(users, selectedUsers),
        statusIdList: inOptionOrder(statuses, selectedStatuses),
        startDate,
        endDate,
      }),
    );
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
      return;
    }
    setRows(result.dataBundle);
    setInitKey((k) => k + 1);
  }

  async function loadStatuses() {
    const result = await ajax(amsPost<Status[]>("Main/AllActiveStatusesRequested", {}));
    if (!result.isSuccess) return loadErrorAlert(result);
    setStatuses([{ label: null, options: result.dataBundle.map((s) => ({ value: s.STATUS_ID, text: s.STATUS })) }]);
  }

  async function loadRequestTypes() {
    const result = await ajax(amsPost<RequestType[]>("Process/AllRequestTypesRequested", {}));
    if (!result.isSuccess) return loadErrorAlert(result);
    setRequestTypes([
      { label: null, options: result.dataBundle.map((t) => ({ value: t.REQUEST_TYPE_ID, text: t.REQUEST_TYPE })) },
    ]);
  }

  async function loadSubordinates() {
    const result = await ajax(amsPost<Subordinate[]>("Process/AllSubordinatesRequested", {}));
    if (!result.isSuccess) return loadErrorAlert(result);
    setUsers([
      {
        label: null,
        options: result.dataBundle.map((u) => ({
          value: u.USERNAME,
          text: `${u.USERNAME}-${u.CALLING_NAME}`,
          subtext: u.DESIGNATION,
        })),
      },
    ]);
  }

  async function requestDetails(requestTypeId: string, basicDataId: string) {
    const result = await ajax(
      amsPost<string>("Process/EmployeeRequestDetailsRequested", { requestTypeId, basicDataId }),
    );
    if (result.isSuccess) showModal("modalRequestDetails", result.dataBundle);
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

  function onCellClick(_row: MyTask, cell: HTMLTableCellElement) {
    const tr = cell.parentElement as HTMLTableRowElement;
    if (cell.classList.contains("icon-detail-data")) {
      requestDetails(inputValue(tr, ".update-request-type-id"), tr.cells[0].innerText);
    } else if (cell.classList.contains("icon-history-data")) {
      requestHistory(tr.cells[1].innerText, tr.cells[0].innerText);
    }
  }

  // $(document).on('click', ...): user cells and download icons, also inside the modals.
  const handlers = useRef({ userData });
  useEffect(() => {
    handlers.current = { userData };
  });
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const user = target?.closest?.<HTMLElement>(".user-detail-data");
      if (user) handlers.current.userData((user.textContent ?? "").split("-")[0]);
      const download = target?.closest?.<HTMLElement>(".icon-download");
      if (download) {
        const documentPath = inputValue(download.parentElement, ".download-document-path");
        window.open(documentUrl("Process/DocumentRequested", documentPath), "_blank");
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  const closeModal = () => setOpenModal(null);

  return (
    <>
      <div className="row">
        <div className="col-md-12  pad-main">
          <div className="row">
            <div className="col-md-12  card-sec">
              <div className="row mar-dash">
                <div className="col-md-12 pad-dash">
                  <div className="row">
                    <div className="col-md-12 dash-inner main-nav-border">
                      <div className="row">
                        <div className="col-md-3 pad-dash">
                          <BootstrapMultiSelect
                            id="optionUsers"
                            groups={users}
                            value={selectedUsers}
                            onChange={setSelectedUsers}
                            onShow={() => {
                              if (optionCount(users) === 0) loadSubordinates();
                            }}
                          />
                        </div>
                        <div className="col-md-3 pad-dash">
                          <BootstrapMultiSelect
                            id="optionRequestType"
                            groups={requestTypes}
                            value={selectedTypes}
                            onChange={setSelectedTypes}
                            onShow={() => {
                              if (optionCount(requestTypes) === 0) loadRequestTypes();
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
                          <BootstrapMultiSelect
                            id="optionStatus"
                            groups={statuses}
                            value={selectedStatuses}
                            onChange={setSelectedStatuses}
                            onShow={() => {
                              if (optionCount(statuses) === 0) loadStatuses();
                            }}
                          />
                        </div>
                        <div className="col-md-2 pad-dash">
                          <button
                            type="button"
                            id="buttonViewData"
                            className="btn btn-outline-danger w-100"
                            onClick={viewData}
                          >
                            View Tasks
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
            <div className="col-md-12  card-sec">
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
      <div id="divModal">
        <BootstrapModal
          id="modalRequestDetails"
          labelledBy="modalRequestDetailsLabel"
          html={modalHtml.modalRequestDetails}
          open={openModal === "modalRequestDetails"}
          onClose={closeModal}
        />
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
      </div>
    </>
  );
}
