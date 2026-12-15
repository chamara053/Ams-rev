"use client";

// Attendance/employeetimecardview and Attendance/employeetimecardedit: a time card request
// opened from Pending Tasks, where the approver views the period and sets the next status.
// The edit page adds the pencil column and its "Select Option" dialog.
import { useMemo, useState, type MouseEvent } from "react";
import BootstrapModal from "@/components/legacy/BootstrapModal";
import BootstrapSelect, { type SelectOption } from "@/components/legacy/BootstrapSelect";
import LegacyDataTable, { type LegacyColumn } from "@/components/legacy/LegacyDataTable";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import MonthPicker from "@/components/legacy/MonthPicker";
import { parseOptions } from "@/lib/parseOptions";
import { amsErrorText, amsPost } from "@/services/ams/client";
import { hiddenCell, monthRange, OptionModal, REPORT_NAME, TimeCardLegend, type TimeCardRow } from "./timeCardShared";

/** The values AMS writes into the original page's hidden inputs. */
export interface TimeCardRequest {
  fromDate: string;
  basicDataId: string;
  requestTypeId: string;
  statusDataId: string;
  statusId: string;
  nextStatusId: string;
  employeeNumber: string;
}

type ModalName = "optionModal" | "modalSwipe";

function swipeClass(cellData: string, notSwiped: boolean, late: boolean) {
  if (cellData === "" && notSwiped) return "not-swiped-background";
  if (late) return "late-background";
  return undefined;
}

function columnsFor(editable: boolean): LegacyColumn<TimeCardRow>[] {
  return [
    { title: "Service Number", thClassName: "d-none", data: (r) => r.serviceNumber, cellClass: hiddenCell },
    { title: "Date value", thClassName: "d-none", data: (r) => r.dateValue, cellClass: hiddenCell },
    { title: "Date", data: (r) => r.date },
    { title: "Day", data: (r) => r.dayOfTheWeek },
    { title: "Category", data: (r) => r.job },
    { title: "Job No", data: (r) => r.jobText },
    {
      title: "IN Time",
      data: (r) => r.inTime,
      cellClass: (d, r) =>
        swipeClass(d, r.swipeCss === "not-swipe-in" || r.swipeCss === "not-swipe", r.swipeLateInCss === "late-in"),
    },
    {
      title: "Out Time",
      data: (r) => r.outTime,
      cellClass: (d, r) =>
        swipeClass(d, r.swipeCss === "not-swipe-out" || r.swipeCss === "not-swipe", r.swipeLateOutCss === "early-out"),
    },
    { title: "Hours", data: (r) => r.duration },
    { title: "Leave Applied", data: (r) => r.remarks },
    { title: "Shift", data: (r) => r.shift },
    ...(editable
      ? [{ title: "", data: (r: TimeCardRow) => r.swipesOption, cellClass: () => "icon-update-data" }]
      : []),
    { title: "", data: (r) => r.swipesHistory, cellClass: () => "icon-history-data" },
    { title: "", thClassName: "d-none", data: (r) => r.inRemarks, cellClass: hiddenCell },
    { title: "", thClassName: "d-none", data: (r) => r.outRemarks, cellClass: hiddenCell },
    { title: "", thClassName: "d-none", data: (r) => r.remarksDetails, cellClass: hiddenCell },
  ];
}

/** createJobCategoryList: every table row as the approver sees it. */
function jobCategoryList(basicDataId: string) {
  const table = document.getElementById("swipeTable") as HTMLTableElement | null;
  const list: Record<string, string>[] = [];
  if (!table) return list;
  for (let i = 1; i < table.rows.length; i++) {
    const cells = table.rows[i].cells;
    list.push({
      EMPLOYEE_NUMBER: cells[0].innerText,
      DATE: cells[2].innerText,
      DAY: cells[3].innerText,
      CATEGORY: cells[4].innerText,
      JOB_NO: cells[5].innerText,
      IN_TIME: cells[6].innerText,
      OUT_TIME: cells[7].innerText,
      HOURS: cells[8].innerText,
      BASIC_DATA_ID: basicDataId,
    });
  }
  return list;
}

interface Props {
  request: TimeCardRequest;
  editable: boolean;
}

export default function TimeCardReview({ request, editable }: Props) {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();
  const columns = useMemo(() => columnsFor(editable), [editable]);

  // $(document).ready: the month of the request's first day; the picker stays disabled.
  const [month] = useState(() => {
    const d = new Date(request.fromDate);
    return `${`0${d.getMonth() + 1}`.slice(-2)}/${d.getFullYear()}`;
  });
  const [statuses, setStatuses] = useState<SelectOption[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [rows, setRows] = useState<TimeCardRow[] | null>(null);
  const [initKey, setInitKey] = useState(0);
  const [openModal, setOpenModal] = useState<ModalName | null>(null);
  const [swipeHtml, setSwipeHtml] = useState("");

  async function viewData() {
    const { startDate, endDate } = monthRange(month);
    const result = await ajax(
      amsPost<{ tableData: TimeCardRow[] }>("Attendance/EmployeeAttendaceDataRequested", {
        employeeNumber: request.employeeNumber,
        startDate,
        endDate,
        basicDataId: request.basicDataId,
        monthYear: month,
      }),
    );
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error", text: amsErrorText(result), type: "error" });
      return;
    }
    setRows(result.dataBundle.tableData);
    setInitKey((k) => k + 1);
  }

  async function loadUpdateStatus() {
    const result = await ajax(
      amsPost<string>("Process/LoadUpdateStatus", {
        requestTypeId: request.requestTypeId,
        basicDataId: request.basicDataId,
        statusId: request.statusId,
        statusDataId: request.statusDataId,
      }),
    );
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error !", text: amsErrorText(result), type: "error" });
      return;
    }
    const options = parseOptions(result.dataBundle);
    setStatuses(options);
    // A select without a title shows its first option once options are added.
    setStatus(options[0]?.value ?? null);
  }

  async function updateData() {
    if (status === null) {
      await sweetAlert({ title: "Required !", text: "Please Select the update Status", type: "error" });
      return;
    }
    const result = await ajax(
      amsPost("Attendance/EmployeeAttendaceDataApproved", {
        statusDataID: request.statusDataId,
        nextStatusId: status,
        basicDataId: request.basicDataId,
        JobCategoryList: jobCategoryList(request.basicDataId),
      }),
    );
    if (result.isSuccess) {
      await sweetAlert({ title: "Success !", text: "The request has been processed successfully", type: "success" });
      window.close();
    } else {
      await sweetAlert({ title: "Error !", text: `${result.errorShow} , ${result.errorMessage}`, type: "error" });
      window.location.reload();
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

  function onCellClick(row: TimeCardRow, _cell: HTMLTableCellElement, event: MouseEvent<HTMLTableCellElement>) {
    const target = event.target as HTMLElement;
    if (editable && target.closest(".viewoptions")) setOpenModal("optionModal");
    if (target.closest(".viewHistory")) swipeDetails(row.serviceNumber, row.dateValue);
  }

  const closeModal = () => setOpenModal(null);

  return (
    <>
      <input type="text" id="fromDate" defaultValue={request.fromDate} hidden />
      <input type="text" id="basicDataId" defaultValue={request.basicDataId} hidden />
      <input type="hidden" id="requestTypeId" defaultValue={request.requestTypeId} hidden />
      <input type="hidden" id="statusDataId" defaultValue={request.statusDataId} hidden />
      <input type="hidden" id="statusId" defaultValue={request.statusId} hidden />
      <input type="hidden" id="nextStatusId" defaultValue={request.nextStatusId} hidden />
      <div className="row">
        <div className="col-md-12 pad-main">
          <div className="row">
            <div className="col-md-12 card-sec">
              <div className="row mar-dash">
                <div className="col-md-12 pad-dash">
                  <div className="row">
                    <div className="col-md-12 dash-inner main-nav-border">
                      <div className="row">
                        <div className="col-md-3 pad-dash">
                          <input
                            type="text"
                            readOnly
                            className="form-control"
                            id="optionUsers"
                            defaultValue={request.employeeNumber}
                          />
                        </div>
                        <div className="col-md-2 pad-dash">
                          <MonthPicker
                            type="text"
                            readOnly
                            className="form-control month-year-input"
                            id="inputMonth"
                            placeholder="Month"
                            disabled
                            style={{ opacity: 0.5 }}
                            value={month}
                            onChange={() => undefined}
                          />
                        </div>
                        <div className="col-md-2 pad-dash">
                          <button type="button" id="buttonViewData" className="btn btn-outline-success w-100" onClick={viewData}>
                            View Attendance
                          </button>
                        </div>
                        <div className="col-md-2 pad-dash offset-1">
                          <BootstrapSelect
                            id="optionUpdateStatus"
                            options={statuses}
                            value={status}
                            onChange={setStatus}
                            onShow={() => {
                              if (statuses.length === 0) loadUpdateStatus();
                            }}
                          />
                        </div>
                        <div className="col-md-2 pad-dash">
                          <button type="button" id="buttonUpdateData" className="btn btn-outline-warning w-100" onClick={updateData}>
                            Update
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
            <div className="col-md-12 pad-dash">
              <div className="row mar-dash">
                <div className="col-md-12 card-sec">
                  <div className="col-md-12 dash-inner main-nav-border right-border-1 top-border-1">
                    <div className="row pad-main">
                      <div className="col-md-12">
                        <LegacyDataTable
                          id="swipeTable"
                          className="table table-bordered zero-padding-table"
                          columns={columns}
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
          </div>
        </div>
      </div>
      <TimeCardLegend />
      <BootstrapModal
        id="modalSwipe"
        labelledBy="modalSwipeLabel"
        html={swipeHtml}
        open={openModal === "modalSwipe"}
        onClose={closeModal}
      />
      <div id="divModal">
        <div className="modal fade" id="modalUserDetails" tabIndex={-1} aria-labelledby="modalUserDetailsLabel" aria-hidden="true" />
      </div>
      {editable && <OptionModal open={openModal === "optionModal"} onClose={closeModal} />}
    </>
  );
}
