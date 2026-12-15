"use client";

// Replica of /AMSCEB/Report/timecardstatusreport.
import { useEffect, useState } from "react";
import BootstrapDatepicker from "@/components/legacy/BootstrapDatepicker";
import BootstrapModal from "@/components/legacy/BootstrapModal";
import BootstrapMultiSelect, { type SelectGroup } from "@/components/legacy/BootstrapMultiSelect";
import LegacyDataTable, { type LegacyColumn } from "@/components/legacy/LegacyDataTable";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import { toYmdSlash } from "@/lib/dates";
import { amsErrorText, amsPost } from "@/services/ams/client";
import { getReportsApi } from "@/services/reports/reportsApi";
import type { AmsResult, TimeCardStatusRow } from "@/types/reports";
import { ReportFilters } from "./ReportLayout";
import { useDesignationFilters } from "./useReportFilters";

const REPORT_NAME = "Time Card Data";

const STATUSES: SelectGroup[] = [
  {
    label: null,
    options: [
      { value: "Pending", text: "Pending" },
      { value: "Completed", text: "Completed" },
      { value: "Not-submitted", text: "Not Submitted" },
    ],
  },
];

const COLUMNS: LegacyColumn<TimeCardStatusRow>[] = [
  { title: "Basic id ", thClassName: "d-none", data: (r) => r.TIMECARD_BASIC_ID, cellClass: () => "d-none" },
  { title: " # ", data: (r) => r.COUNT },
  {
    title: "Employee Number",
    data: (r) => r.EMPLOYEE_NUMBER,
    cellClass: (data) => (data.includes("-") ? "user-detail-data" : undefined),
  },
  { title: "Duration / Period", data: (r) => r.DURATION },
  { title: "Location of Work", data: (r) => r.LOCATION },
  { title: "Designation", data: (r) => r.DESIGNATION },
  { title: "Current status", data: (r) => r.STATUS },
  { title: "", data: (r) => r.ACTION, cellClass: (data) => (data !== "" ? "icon-update-data" : undefined) },
];

const isPeriodStart = (day: Date) => day.getDate() === 1 || day.getDate() === 16;

export default function TimeCardStatusReport() {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();
  const [startDate, setStartDate] = useState("");
  const { designations, typeSelect, designationSelect } = useDesignationFilters();
  const [statuses, setStatuses] = useState<string[]>([]);
  const [rows, setRows] = useState<TimeCardStatusRow[] | null>(null);
  const [initKey, setInitKey] = useState(0);
  const [openModal, setOpenModal] = useState<"modalUserDetails" | "modalConfirmUpdate" | null>(null);
  const [userHtml, setUserHtml] = useState("");
  const [basicDataId, setBasicDataId] = useState("");

  useEffect(() => {
    const today = new Date();
    const timer = setTimeout(() => setStartDate(toYmdSlash(new Date(today.getFullYear(), today.getMonth(), 1))), 0);
    return () => clearTimeout(timer);
  }, []);

  const closeModal = () => setOpenModal(null);

  const detailErrorAlert = (result: AmsResult<unknown>) =>
    sweetAlert({ title: "Error !", text: `${result.errorShow} , ${result.errorMessage}`, type: "error" });

  async function viewData() {
    const result = await ajax(
      getReportsApi().timeCardStatus({ designationIdList: designations, startDate, statusList: statuses }),
    );
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error", text: amsErrorText(result), type: "error" });
      return;
    }
    setRows(result.dataBundle);
    setInitKey((key) => key + 1);
  }

  async function showUser(username: string) {
    const result = await ajax(amsPost<string>("Process/UserDataRequested", { username }));
    if (!result.isSuccess) {
      await detailErrorAlert(result);
      return;
    }
    setUserHtml(result.dataBundle);
    setOpenModal("modalUserDetails");
  }

  // Puts an approved time card back to working.
  async function submitUpdate() {
    const result = await ajax(amsPost("Attendance/TimeCardDeleteRequested", { basicDataId }));
    if (!result.isSuccess) {
      await detailErrorAlert(result);
      return;
    }
    await sweetAlert({ title: "Success !", text: "Data has been updated successfully.", type: "success" });
    await viewData();
  }

  function onCellClick(row: TimeCardStatusRow, cell: HTMLTableCellElement) {
    if (cell.classList.contains("user-detail-data")) {
      showUser((cell.textContent ?? "").split("-")[0]);
    } else if (cell.classList.contains("icon-update-data")) {
      setBasicDataId(row.TIMECARD_BASIC_ID);
      setOpenModal("modalConfirmUpdate");
    }
  }

  return (
    <>
      <div className="row">
        <div className="col-md-12  pad-main">
          <ReportFilters title="Time Card Status Report">
            <div className="col-md-2 pad-dash">
              <BootstrapDatepicker
                type="text"
                readOnly
                className="form-control datepicker"
                id="inputStartDate"
                placeholder="Start"
                format="yyyy/mm/dd"
                beforeShowDay={isPeriodStart}
                value={startDate}
                onChange={setStartDate}
              />
            </div>
            <div className="col-md-3 pad-dash">
              <BootstrapMultiSelect {...typeSelect} />
            </div>
            <div className="col-md-3 pad-dash">
              <BootstrapMultiSelect {...designationSelect} />
            </div>
            <div className="col-md-2 pad-dash">
              <BootstrapMultiSelect
                id="optionStatus"
                groups={STATUSES}
                value={statuses}
                onChange={setStatuses}
                selectedTextFormat="values"
              />
            </div>
            <div className="col-md-2 pad-dash">
              <button type="button" id="buttonViewData" className="btn btn-outline-info w-100" onClick={viewData}>
                View
              </button>
            </div>
          </ReportFilters>
          <div className="row" id="print">
            <div className="col-md-12  card-sec-report">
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
                        rowClass={(row) => row.BACKGROUND_CSS}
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
        id="modalUserDetails"
        labelledBy="modalUserDetailsLabel"
        html={userHtml}
        open={openModal === "modalUserDetails"}
        onClose={closeModal}
      />
      <BootstrapModal
        id="modalConfirmUpdate"
        labelledBy="modalConfirmDeleteLabel"
        open={openModal === "modalConfirmUpdate"}
        onClose={closeModal}
        onContentClick={(target) => {
          if (target.closest("#buttonUpdateSubmit")) submitUpdate();
        }}
      >
        <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header modal-header-success">
              <h5 className="modal-title">Confirmation of Update</h5>
              <button type="button" className="close" data-dismiss="modal" aria-label="Close">
                <span aria-hidden="true">&times;</span>
              </button>
            </div>
            <div className="modal-body min-height-40">
              <div className="row">
                <div className="col-md-12 pad-dash">
                  <div className="row">
                    <div className="col-md-12">
                      Are you sure you want to update this timecard from Approved to Working ?
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <input type="hidden" className="basic-data-id" value={basicDataId} />
              <button id="buttonUpdateSubmit" className="btn btn-outline-success" data-dismiss="modal">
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
