"use client";

// Process/pendingtask: the requests waiting for the signed-in officer.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import BootstrapModal from "@/components/legacy/BootstrapModal";
import BootstrapMultiSelect, {
  type SelectGroup,
} from "@/components/legacy/BootstrapMultiSelect";
import BootstrapSelect, {
  type SelectOption,
} from "@/components/legacy/BootstrapSelect";
import LegacyDataTable, {
  type LegacyColumn,
} from "@/components/legacy/LegacyDataTable";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import { amsPost, documentUrl, fetchSessionUser } from "@/services/ams/client";
import type { AmsResult } from "@/types/ams";
import { toAppRoute } from "@/lib/routes";

interface PendingTask {
  BASIC_DATA_ID: string;
  STATUS_DATA_ID: string;
  REFERENCE_NUMBER: string;
  REQUEST_TYPE: string;
  REQUESTER_F: string;
  LOCATION: string;
  CREATED_DTM: string;
  ASSIGNER_F: string;
  STATUS: string;
  HISTORY: string;
  UPDATE: string;
}

interface RequestType {
  REQUEST_TYPE: string;
  REQUEST_TYPE_ID: string;
}

const REPORT_NAME = "Pending tasks list";
const BULK_REQUEST_TYPE_IDS = [
  "1",
  "8",
  "7",
  "2",
  "3",
  "10",
  "11",
  "14",
  "17",
  "18",
  "4",
  "5",
];

const hiddenUnlessNA = (cellData: string) =>
  cellData !== "N/A" ? "d-none" : undefined;
const userDetail = (cellData: string) =>
  cellData.includes("-") ? "user-detail-data" : undefined;

const COLUMNS: LegacyColumn<PendingTask>[] = [
  {
    title: "Basic data Id",
    thClassName: "d-none",
    data: (r) => r.BASIC_DATA_ID,
    cellClass: hiddenUnlessNA,
  },
  {
    title: "Status data Id",
    thClassName: "d-none",
    data: (r) => r.STATUS_DATA_ID,
    cellClass: hiddenUnlessNA,
  },
  { title: "Reference", data: (r) => r.REFERENCE_NUMBER },
  { title: "Request category", data: (r) => r.REQUEST_TYPE },
  { title: "Requester", data: (r) => r.REQUESTER_F, cellClass: userDetail },
  { title: "Place of work", data: (r) => r.LOCATION },
  { title: "Requested on", data: (r) => r.CREATED_DTM },
  { title: "Assign to", data: (r) => r.ASSIGNER_F, cellClass: userDetail },
  { title: "Current status", data: (r) => r.STATUS },
  {
    title: "",
    data: (r) => r.HISTORY,
    cellClass: (d) => (d !== "N/A" ? "icon-history-data" : undefined),
  },
  {
    title: "",
    data: (r) => r.UPDATE,
    cellClass: (d) => (d !== "N/A" ? "icon-update-data" : undefined),
  },
];

// The page each request type opens from "Edit and Update" / "View and Update".
const EDIT_PAGES: Record<string, string> = {
  "1": "/AMSCEB/Process/userregistrationedit",
  "8": "/AMSCEB/Holiday/employeepostworkonholidayedit",
  "7": "/AMSCEB/Attendance/employeemovementsclosureedit",
  "2": "/AMSCEB/Attendance/employeeattendancecorrectionedit",
  "14": "/AMSCEB/Attendance/employeemovementsclosurebulkedit",
  "9": "/AMSCEB/Attendance/employeetimecardedit",
  "16": "/AMSCEB/Holiday/employeepostworkonholidaybulkedit",
};
const VIEW_PAGES: Record<string, string> = {
  "9": "/AMSCEB/Attendance/employeetimecardview",
  "6": "/AMSCEB/Roster/employeerosterview",
  "12": "/AMSCEB/Roster/employeerosterview",
};

type ModalName = "modalRequestDetails" | "modalHistory" | "modalUserDetails";

const inputValue = (scope: Element | null | undefined, selector: string) =>
  scope?.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)
    ?.value ?? "";

export default function PendingTasks() {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();

  const [logInUser, setLogInUser] = useState("");
  const [groups, setGroups] = useState<SelectGroup[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [bulkChecked, setBulkChecked] = useState(false);
  const [bulkEnabled, setBulkEnabled] = useState(false);
  const [rows, setRows] = useState<PendingTask[] | null>(null);
  const [initKey, setInitKey] = useState(0);
  const [selectedRow, setSelectedRow] = useState<PendingTask | null>(null);

  const [modalHtml, setModalHtml] = useState<Record<ModalName, string>>({
    modalRequestDetails: "",
    modalHistory: "",
    modalUserDetails: "",
  });
  const [openModal, setOpenModal] = useState<ModalName | null>(null);
  const [updateStatus, setUpdateStatus] = useState<{
    options: SelectOption[];
    value: string | null;
  }>({
    options: [],
    value: null,
  });

  useEffect(() => {
    fetchSessionUser().then((user) => setLogInUser(user.username));
  }, []);

  const allOptions = groups.flatMap((g) => g.options);
  // $("#optionRequestType").val(): selected values in option order.
  const requestTypeIdList = allOptions
    .map((o) => o.value)
    .filter((v) => selectedTypes.includes(v));

  const errorAlert = (result: AmsResult<unknown>) =>
    sweetAlert({
      title: "Error !",
      text: `${result.errorShow} , ${result.errorMessage}`,
      type: "error",
    });

  function showModal(name: ModalName, html: string) {
    setModalHtml((current) => ({ ...current, [name]: html }));
    setOpenModal(name);
  }

  async function viewData() {
    const result = await ajax(
      amsPost<PendingTask[]>("Process/PendingTasksRequested", {
        requestTypeIdList,
      }),
    );
    if (!result.isSuccess) {
      await sweetAlert({
        title: "Error",
        text: `${result.errorMessage} ${result.errorShow}`,
        type: "error",
      });
      return;
    }
    const dataList = result.dataBundle;
    setRows(dataList);
    setInitKey((k) => k + 1);
    if (
      logInUser !== "" &&
      requestTypeIdList.length > 0 &&
      dataList.length > 0
    ) {
      setBulkEnabled(
        requestTypeIdList.every((id) => BULK_REQUEST_TYPE_IDS.includes(id)),
      );
    }
  }

  async function loadRequestTypes() {
    const result = await ajax(
      amsPost<RequestType[]>("Process/AllRequestTypesRequested", {}),
    );
    if (!result.isSuccess) {
      await sweetAlert({
        title: "Error !",
        text: `${result.errorMessage} ${result.errorShow}`,
        type: "error",
      });
      return;
    }
    const toOption = (t: RequestType) => ({
      value: t.REQUEST_TYPE_ID,
      text: t.REQUEST_TYPE,
    });
    setGroups([
      {
        label: "Bulk Approval",
        options: result.dataBundle
          .filter((t) => BULK_REQUEST_TYPE_IDS.includes(t.REQUEST_TYPE_ID))
          .map(toOption),
      },
      {
        label: "Single Approval",
        options: result.dataBundle
          .filter((t) => !BULK_REQUEST_TYPE_IDS.includes(t.REQUEST_TYPE_ID))
          .map(toOption),
      },
    ]);
  }

  function selectAllBulk(checked: boolean) {
    setBulkChecked(checked);
    // selectpicker('val', list) keeps only values that exist as options.
    setSelectedTypes(
      checked
        ? BULK_REQUEST_TYPE_IDS.filter((id) =>
            allOptions.some((o) => o.value === id),
          )
        : [],
    );
  }

  async function requestDetails(
    requestTypeId: string,
    basicDataId: string,
    statusId: string,
    statusDataId: string,
  ) {
    const result = await ajax(
      amsPost<string>("Process/RequestDetailsRequested", {
        requestTypeId,
        basicDataId,
        statusId,
        statusDataId,
      }),
    );
    if (result.isSuccess) showModal("modalRequestDetails", result.dataBundle);
    else await errorAlert(result);
  }

  async function requestHistory(statusDataId: string, basicDataId: string) {
    const result = await ajax(
      amsPost<string>("Process/RequestHistoryRequested", {
        statusDataId,
        basicDataId,
      }),
    );
    if (result.isSuccess) showModal("modalHistory", result.dataBundle);
    else await errorAlert(result);
  }

  async function userData(username: string) {
    const result = await ajax(
      amsPost<string>("Process/UserDataRequested", { username }),
    );
    if (result.isSuccess) showModal("modalUserDetails", result.dataBundle);
    else await errorAlert(result);
  }

  function onCellClick(row: PendingTask, cell: HTMLTableCellElement) {
    const tr = cell.parentElement as HTMLTableRowElement;
    if (cell.classList.contains("icon-update-data")) {
      setSelectedRow(row);
      requestDetails(
        inputValue(tr, ".update-request-type-id"),
        tr.cells[0].innerText,
        inputValue(tr, ".update-status-id"),
        tr.cells[1].innerText,
      );
    } else if (cell.classList.contains("icon-history-data")) {
      requestHistory(tr.cells[1].innerText, tr.cells[0].innerText);
    }
  }

  // $(document).on('click', '.user-detail-data'): also applies inside the modals.
  const userDataRef = useRef(userData);
  useEffect(() => {
    userDataRef.current = userData;
  });
  useEffect(() => {
    const onClick = (event: globalThis.MouseEvent) => {
      const cell = (event.target as HTMLElement | null)?.closest?.<HTMLElement>(
        ".user-detail-data",
      );
      if (cell) userDataRef.current((cell.textContent ?? "").split("-")[0]);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  function removeSelectedRow() {
    if (selectedRow)
      setRows(
        (current) => current?.filter((r) => r !== selectedRow) ?? current,
      );
  }

  function openRequestPage(original: string, query: string) {
    window.open(`${toAppRoute(original)}${query}`, "_blank")?.focus();
  }

  async function updateRequest(container: HTMLElement) {
    const footer = container.querySelector(
      "#buttonUpdateRequest",
    )?.parentElement;
    const statusDataId = inputValue(footer, "#modalUpdateStatusDataId");
    const remarks = inputValue(container, "#inputRemarks");
    const result = await ajax(
      amsPost("Process/TaskStatusUpdated", {
        statusDataId,
        nextStatusId: updateStatus.value,
        remarks,
      }),
    );
    if (result.isSuccess) {
      await sweetAlert({
        title: "Success !",
        text: "The request has been processed successfully",
        type: "success",
      });
    } else {
      await errorAlert(result);
    }
    await viewData();
  }

  function editOrViewAndUpdate(
    button: HTMLElement,
    pages: Record<string, string>,
    view: boolean,
  ) {
    const scope = button.parentElement;
    const requestTypeId = inputValue(scope, "#modalUpdateRequestTypeId");
    const statusDataId = inputValue(scope, "#modalUpdateStatusDataId");
    const statusId = inputValue(scope, "#modalUpdateStatusId");
    const basicDataId = inputValue(scope, "#modalUpdateBasicDataId");
    const nextStatusId = updateStatus.value ?? "";
    const page = pages[requestTypeId];
    if (!page) return;
    let query = `?requestTypeId=${requestTypeId}&statusDataId=${statusDataId}&statusId=${statusId}&basicDataId=${basicDataId}`;
    if (view || requestTypeId === "9") query += `&nextStatusId=${nextStatusId}`;
    if (view && requestTypeId === "6") query += "&editRoster=false";
    if (view && requestTypeId === "12") query += "&editRoster=true";
    removeSelectedRow();
    openRequestPage(page, query);
  }

  function onModalContentClick(target: HTMLElement, container: HTMLElement) {
    if (target.closest("#buttonUpdateRequest")) {
      updateRequest(container);
    } else if (target.closest("#buttonEditAndUpdate")) {
      editOrViewAndUpdate(
        target.closest("#buttonEditAndUpdate")!,
        EDIT_PAGES,
        false,
      );
    } else if (target.closest("#buttonViewAndUpdate")) {
      editOrViewAndUpdate(
        target.closest("#buttonViewAndUpdate")!,
        VIEW_PAGES,
        true,
      );
    } else if (target.closest(".viewDocument, .downloadDocument")) {
      const trigger = target.closest<HTMLElement>(
        ".viewDocument, .downloadDocument",
      )!;
      const documentPath = inputValue(
        trigger.parentElement,
        "#modalUpdateDocumentPath",
      );
      if (documentPath === "") {
        sweetAlert({
          title: "Error !",
          text: "No Document Attached",
          type: "error",
        });
      } else if (trigger.classList.contains("viewDocument")) {
        window.open(
          documentUrl("Process/DocumentPdfRequested", documentPath),
          "_blank",
        );
      } else {
        window.location.href = documentUrl(
          "Process/DocumentDownloadRequested",
          documentPath,
        );
      }
    } else if (target.closest(".icon-download")) {
      const documentPath = inputValue(
        target.closest(".icon-download")!.parentElement,
        ".download-document-path",
      );
      window.open(
        documentUrl("Process/DocumentRequested", documentPath),
        "_blank",
      );
    }
  }

  // $("#optionUpdateStatus").selectpicker("refresh") on the select inside the server HTML.
  function enhanceRequestDetails(container: HTMLElement) {
    const select = container.querySelector<HTMLSelectElement>(
      "select#optionUpdateStatus",
    );
    let mount = container.querySelector<HTMLElement>(
      "[data-mount='optionUpdateStatus']",
    );
    if (select && !mount) {
      const options = Array.from(select.options, (o) => ({
        value: o.value,
        text: o.text,
      }));
      mount = document.createElement("div");
      mount.dataset.mount = "optionUpdateStatus";
      mount.style.display = "contents";
      select.replaceWith(mount);
      queueMicrotask(() =>
        setUpdateStatus({ options, value: select.value || null }),
      );
    }
    if (!mount) return null;
    return createPortal(
      <BootstrapSelect
        id="optionUpdateStatus"
        options={updateStatus.options}
        value={updateStatus.value}
        onChange={(value) =>
          setUpdateStatus((current) => ({ ...current, value }))
        }
      />,
      mount,
    );
  }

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
                          <div className="input-group">
                            <BootstrapMultiSelect
                              id="optionRequestType"
                              groups={groups}
                              value={selectedTypes}
                              onChange={setSelectedTypes}
                              onShow={() => {
                                if (allOptions.length === 0) loadRequestTypes();
                              }}
                            />
                            <div className="input-group-append">
                              <span className="input-group-text">
                                <input
                                  type="checkbox"
                                  className=""
                                  id="checkBoxSelectAllBulk"
                                  checked={bulkChecked}
                                  onChange={(e) =>
                                    selectAllBulk(e.target.checked)
                                  }
                                />
                              </span>
                            </div>
                          </div>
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
                        <div className="col-md-2 pad-dash">
                          <button
                            type="button"
                            id="buttonUpdateBulk"
                            className="btn btn-outline-warning w-100"
                            disabled={!bulkEnabled}
                            style={{
                              opacity: bulkEnabled ? 1 : 0.5,
                              visibility: bulkEnabled ? "visible" : "hidden",
                            }}
                            onClick={bulkApproval}
                          >
                            Bulk Approval
                          </button>
                        </div>
                      </div>
                      <input
                        type="hidden"
                        id="hiddenLogInUser"
                        value={logInUser}
                      />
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
          onClose={() => setOpenModal(null)}
          onContentClick={onModalContentClick}
          enhance={enhanceRequestDetails}
        />
        <BootstrapModal
          id="modalHistory"
          labelledBy="modalHistoryLabel"
          html={modalHtml.modalHistory}
          open={openModal === "modalHistory"}
          onClose={() => setOpenModal(null)}
          onContentClick={onModalContentClick}
        />
        <BootstrapModal
          id="modalUserDetails"
          labelledBy="modalUserDetailsLabel"
          html={modalHtml.modalUserDetails}
          open={openModal === "modalUserDetails"}
          onClose={() => setOpenModal(null)}
          onContentClick={onModalContentClick}
        />
      </div>
    </>
  );

  async function bulkApproval() {
    const approvalList = (rows ?? []).map((row) => ({
      STATUS_DATA_ID: row.STATUS_DATA_ID,
      REMARKS: "Request Approved",
      NEXT_STATUS_ID: "3",
    }));
    const result = await ajax(
      amsPost("Process/BulkTaskStatusUpdated", { approvalList }),
    );
    if (result.isSuccess) {
      await sweetAlert({
        title: "Success !",
        text: "The request has been processed successfully",
        type: "success",
      });
    } else {
      await errorAlert(result);
    }
    await viewData();
  }
}
