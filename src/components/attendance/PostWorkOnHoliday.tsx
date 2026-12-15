"use client";

// Attendance/employeepostworkonholiday and employeepostworkonholidaybulk: the user's progress
// reports, the dialog that lists approved requests to work on a holiday, and the dialog that
// reports how far the work got, for the user or (bulk) for the employees of the request.
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import BootstrapDatepicker from "@/components/legacy/BootstrapDatepicker";
import BootstrapModal from "@/components/legacy/BootstrapModal";
import LegacyDataTable, { type LegacyColumn, type Order } from "@/components/legacy/LegacyDataTable";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import { toYmdSlash } from "@/lib/dates";
import { sanitizeHtml } from "@/lib/sanitize-html";
import { amsPost } from "@/services/ams/client";
import SelfRequestList from "./SelfRequestList";

interface ApprovedWork {
  PRE_WORK_ON_HOLIDAY_ID?: string;
  PRE_WORK_ON_HOLIDAY_BULK_ID?: string;
  STATUS_DATA_ID: string;
  REFERENCE_NUMBER: string;
  DATE: string;
  TASKS?: string;
  JOB_PROGRESS?: string;
  EDIT: string;
  HISTORY: string;
}

interface Progress {
  id: string;
  date: string;
  tasks: string;
}

/** A row of the bulk dialog: the cells of the <tr> markup AMS returns. */
interface BulkRow {
  cells: { html: string; className: string }[];
}

interface Bar {
  className: string;
  width?: string;
  now: string;
}

const always = (className: string) => () => className;
const NO_ORDER: Order = [];

const APPROVED: LegacyColumn<ApprovedWork>[] = [
  { title: "PRE WORK ON HOLIDAY ID", thClassName: "d-none", data: (r) => r.PRE_WORK_ON_HOLIDAY_ID ?? "", cellClass: always("d-none") },
  { title: "STATUS DATA ID", thClassName: "d-none", data: (r) => r.STATUS_DATA_ID, cellClass: always("d-none") },
  { title: "REFERENCE NUMBER", scope: "col", data: (r) => r.REFERENCE_NUMBER },
  { title: "DATE", scope: "col", data: (r) => r.DATE },
  { title: "TASKS", scope: "col", data: (r) => r.TASKS ?? "" },
  { title: "JOB PROGRESS", thClassName: "d-none", data: (r) => r.JOB_PROGRESS ?? "", cellClass: always("d-none") },
  { title: "", scope: "col", data: (r) => r.EDIT },
  { title: "", scope: "col", data: (r) => r.HISTORY },
];

const APPROVED_BULK: LegacyColumn<ApprovedWork>[] = [
  { title: "PRE WORK ON HOLIDAY ID", thClassName: "d-none", data: (r) => r.PRE_WORK_ON_HOLIDAY_BULK_ID ?? "", cellClass: always("d-none") },
  { title: "STATUS DATA ID", thClassName: "d-none", data: (r) => r.STATUS_DATA_ID, cellClass: always("d-none") },
  { title: "REFERENCE NUMBER", scope: "col", data: (r) => r.REFERENCE_NUMBER },
  { title: "DATE", scope: "col", data: (r) => r.DATE },
  { title: "", scope: "col", data: (r) => r.EDIT },
  { title: "", scope: "col", data: (r) => r.HISTORY },
];

const BULK_COLUMNS: LegacyColumn<BulkRow>[] = [
  "PRE WORK ON HOLIDAY ID",
  "EMPLOYEE NUMBER",
  "DATE",
  "JOB",
  "PROGRESS",
  "PROGRESS BAR",
].map((title, i) => ({
  title,
  thClassName: i === 0 ? "d-none" : undefined,
  scope: i === 0 ? undefined : "col",
  data: (r) => r.cells[i]?.html ?? "",
  cellClass: (_, r) => r.cells[i]?.className || undefined,
  // columnDefs render for column 0: it orders by a checkbox these rows don't have.
  sortData: i === 0 ? () => "0" : undefined,
}));

/** row.add($(row)) */
function parseRow(markup: string): BulkRow {
  const table = document.createElement("table");
  table.innerHTML = `<tbody>${sanitizeHtml(markup, "tbody")}</tbody>`;
  const tr = table.tBodies[0].rows[0];
  return { cells: tr ? Array.from(tr.cells, (td) => ({ html: td.innerHTML, className: td.className })) : [] };
}

/** The bar's colour; text that is not a number fails every comparison and is green. */
function barClass(progress: string) {
  const n = Number(progress);
  if (n < 25) return "bg-danger";
  if (n < 50) return "bg-warning";
  if (n < 75) return "bg-info";
  return "bg-success";
}

/** The width, when the browser accepts it; otherwise the bar stays as it is. */
const barWidth = (progress: string) => (CSS.supports("width", `${progress}%`) ? `${progress}%` : undefined);

type Dialog = "modalAddElement" | "modalAddElement123";

export default function PostWorkOnHoliday({ bulk }: { bulk: boolean }) {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();
  const [open, setOpen] = useState<Record<Dialog, boolean>>({ modalAddElement: false, modalAddElement123: false });
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [approved, setApproved] = useState<ApprovedWork[] | null>(null);
  const [approvedKey, setApprovedKey] = useState(0);
  const [progress, setProgress] = useState<Progress[] | null>(null);
  const [bulkRows, setBulkRows] = useState<BulkRow[] | null>(null);
  const [subKey, setSubKey] = useState(0);
  // What the single page's dialog holds.
  const [tasks, setTasks] = useState("");
  const [percent, setPercent] = useState("");
  const [bar, setBar] = useState<Bar>({ className: "", now: "" });
  const subTableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const today = toYmdSlash(new Date());
    /* eslint-disable react-hooks/set-state-in-effect -- today's date is only known in the browser */
    setStartDate(today);
    setEndDate(today);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const show = (dialog: Dialog, value: boolean) => setOpen((o) => ({ ...o, [dialog]: value }));

  async function loadApproved() {
    const result = await ajax(
      amsPost<ApprovedWork[] | null>(
        bulk ? "Holiday/RequestAllApprovedPreWorkOnHolidayBulkRequests" : "Holiday/RequestAllApprovedPreWorkOnHolidayRequests",
        { startDate, endDate },
      ),
    );
    if (!result.isSuccess) return;
    setApproved(result.dataBundle ?? []);
    setApprovedKey((k) => k + 1);
  }

  /** The edit icon: the page takes the request's values from the row's text. */
  async function editProgress(tr: HTMLTableRowElement) {
    const text = Array.from(tr.cells, (td) => td.innerText);
    if (bulk) {
      const result = await ajax(
        amsPost<string[]>("Holiday/GetPreWorkOnHolidaySubData", { basicDataId: text[0], date: text[3] }),
      );
      if (!result.isSuccess) {
        await sweetAlert({ title: `${result.errorMessage} ${result.errorShow}`, type: "warning" });
        return;
      }
      // The page builds this table while its dialog is still hidden, so its columns get no width.
      flushSync(() => {
        setBulkRows(result.dataBundle.map(parseRow));
        setSubKey((k) => k + 1);
      });
    } else {
      const [id, , , date, work, done] = text;
      const result = await ajax(amsPost("Holiday/checkForSwipeData", { date }));
      if (!result.isSuccess) {
        await sweetAlert({ title: `${result.errorMessage} ${result.errorShow}`, type: "warning" });
        return;
      }
      setProgress([{ id, date, tasks: work }]);
      setTasks(work);
      setPercent(done);
      const className = barClass(done);
      // From 50 to 74 the page reads the width from a misspelt field, so the bar starts empty.
      setBar({ className, width: className === "bg-info" ? undefined : barWidth(done), now: done });
      setSubKey((k) => k + 1);
    }
    show("modalAddElement123", true);
  }

  /** keyup on .progressInput */
  function progressTyped(value: string) {
    setBar((b) => ({ className: barClass(value), width: barWidth(value) ?? b.width, now: value }));
  }

  /** The same keyup for the bulk rows, whose inputs and bars are AMS's own markup. */
  function bulkProgressTyped(event: KeyboardEvent<HTMLDivElement>) {
    const input = event.target as HTMLInputElement;
    if (!bulk || !input.classList.contains("progressInput")) return;
    const element = document.getElementById(`bar-${input.id.split("-")[1]}`);
    if (!element) return;
    const current = element.className.split(" ")[1];
    if (current) element.classList.remove(current);
    element.classList.add(barClass(input.value));
    const width = barWidth(input.value);
    if (width !== undefined) element.style.width = width;
    element.setAttribute("aria-valuenow", input.value);
  }

  /** createUpdatedWorkProgressRequestObj: the rows the table shows. */
  function progressRequests() {
    const table = subTableRef.current?.querySelector<HTMLTableElement>("#tableSub");
    if (!table) return null;
    const valueIn = (cell: HTMLTableCellElement) => (cell.childNodes[0] as HTMLInputElement | undefined)?.value;
    const list: Record<string, string | undefined>[] = [];
    for (let i = 1; i < table.rows.length; i++) {
      const cells = table.rows[i].cells;
      // The original fails on the table's "no records" row, and nothing is sent.
      if (cells.length < (bulk ? 6 : 5)) return null;
      list.push(
        bulk
          ? {
              PRE_WORK_ON_HOLIDAY_BULK_ID: cells[0].innerText,
              EMPLOYEE_NUMBER: cells[1].innerText.split("-")[0],
              DATE: cells[2].innerText,
              TASKS: valueIn(cells[3]),
              JOB_PROGRESS: valueIn(cells[4]),
            }
          : { PRE_WORK_ON_HOLIDAY_ID: cells[0].innerText, TASKS: valueIn(cells[2]), JOB_PROGRESS: valueIn(cells[3]) },
      );
    }
    return list;
  }

  async function submitProgress() {
    const list = progressRequests();
    if (!list) return;
    const data = new FormData();
    data.append("progressReqDataDic", JSON.stringify(list));
    const result = await ajax(
      amsPost(bulk ? "Holiday/UpdateWorkOnHolidayProgressBulk" : "Holiday/UpdateWorkOnHolidayProgress", data),
    );
    if (result.isSuccess) {
      await sweetAlert({ title: "Success!", text: "Request Successfully Updated..!!", type: "success" });
      window.location.reload();
    } else {
      await sweetAlert({ title: "Sorry,Error Occured.", text: "Error occurred..!!", type: "error" });
    }
  }

  const progressColumns: LegacyColumn<Progress>[] = [
    { title: "PRE WORK ON HOLIDAY ID", thClassName: "d-none", data: (r) => r.id, cellClass: always("d-none") },
    { title: "DATE", scope: "col", data: (r) => r.date },
    {
      title: "JOB",
      scope: "col",
      data: (r) => `<textarea>${r.tasks}</textarea>`,
      render: (r) => <textarea id={`job-${r.id}`} rows={5} value={tasks} onChange={(e) => setTasks(e.target.value)} />,
    },
    {
      title: "PROGRESS",
      scope: "col",
      data: () => "<input>",
      render: (r) => (
        <input
          type="text"
          id={`progress-${r.id}`}
          name={`progress-${r.id}`}
          className="progressInput"
          value={percent}
          onChange={(e) => setPercent(e.target.value)}
          onKeyUp={(e) => progressTyped(e.currentTarget.value)}
        />
      ),
    },
    {
      title: "PROGRESS BAR",
      scope: "col",
      data: () => "<div></div>",
      render: (r) => (
        <div className="progress">
          <div
            className={`progress-bar ${bar.className}`}
            role="progressbar"
            style={{ width: bar.width }}
            // Whatever was typed, as the page writes it.
            aria-valuenow={bar.now as unknown as number}
            aria-valuemin={0}
            aria-valuemax={100}
            id={`bar-${r.id}`}
          />
        </div>
      ),
    },
  ];

  const period = (id: "startDate" | "endDate", value: string, onChange: (value: string) => void) => (
    <BootstrapDatepicker
      id={id}
      name={id}
      type="text"
      placeholder="Date"
      className="form-control input-md"
      readOnly
      format="yyyy/mm/dd"
      autoclose
      value={value}
      onChange={onChange}
    />
  );

  const addDialog = (
    <BootstrapModal
      id="modalAddElement"
      labelledBy="modalRequestDetailsLabel"
      open={open.modalAddElement}
      onClose={() => show("modalAddElement", false)}
    >
      <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content min-height-70 min-width-70">
          <div className="modal-header modal-header-success">
            <h5 className="modal-title">{bulk ? "Work On Holiday Bulk Progress" : "Work On Holiday Progress"}</h5>
            <button type="button" className="close" data-dismiss="modal" aria-label="Close">
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <div className="modal-body min-height-70">
            <div className="row">
              <div className="col-md-12 pad-main">
                <div className="row">
                  <div className="col-md-12 pad-main">
                    <div className="row">
                      <div className="col-md-12 card-sec">
                        <div className="row mar-form-data">
                          <div className="col-md-2 pad-dash">{period("startDate", startDate, setStartDate)}</div>
                          <div className="col-md-2 pad-dash">{period("endDate", endDate, setEndDate)}</div>
                          <div className="col-md-2 pad-dash offset-6">
                            <button className="btn btn-outline-info w-100" id="submit" onClick={loadApproved}>
                              Submit
                            </button>
                          </div>
                        </div>
                      </div>
                      <div className="col-md-12 card-sec">
                        <div className="col-md-12 table-responsive">
                          <LegacyDataTable
                            id="tableBasic"
                            className="table table-striped fullWidth"
                            columns={bulk ? APPROVED_BULK : APPROVED}
                            rows={approved}
                            initKey={approvedKey}
                            ordering={false}
                            onCellClick={(_row, cell, event) => {
                              if ((event.target as HTMLElement).closest(".icon-edit-data"))
                                editProgress(cell.parentElement as HTMLTableRowElement);
                            }}
                          />
                        </div>
                      </div>
                      <br />
                    </div>
                  </div>
                </div>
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
  );

  return (
    <SelfRequestList
      heading="WORK ON HOLIDAY PROGRESS"
      requestTypeId={bulk ? "16" : "8"}
      autoclose
      onCreateNew={() => show("modalAddElement", true)}
      addDialog={addDialog}
    >
      <BootstrapModal
        id="modalAddElement123"
        role="dialog"
        open={open.modalAddElement123}
        onClose={() => show("modalAddElement123", false)}
      >
        <div className="modal-dialog modal-dialog-centered modal-xl" role="document">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title" id="headerModalAddElement">
                {bulk ? "Edit Work On Holiday Bulk Progress" : "Edit Work On Holiday Progress"}
              </h5>
              <button type="button" className="close" data-dismiss="modal" aria-label="Close">
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <div className="modal-body">
              <div className="row">
                <div className="col-md-12">
                  <div className="row">
                    <div className="col-md-12 card-sec">
                      <div className="col-md-12 table-responsive" ref={subTableRef} onKeyUp={bulkProgressTyped}>
                        {bulk ? (
                          <LegacyDataTable
                            id="tableSub"
                            className="table table-striped"
                            columns={BULK_COLUMNS}
                            rows={bulkRows}
                            initKey={subKey}
                            dom="lfrtip"
                            initialOrder={NO_ORDER}
                            source="added"
                          />
                        ) : (
                          <LegacyDataTable
                            id="tableSub"
                            className="table table-striped"
                            columns={progressColumns}
                            rows={progress}
                            initKey={subKey}
                            autoWidth={false}
                          />
                        )}
                      </div>
                    </div>
                    <br />
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button id="buttonSubmit" className="btn btn-primary" onClick={submitProgress}>
                Submit
              </button>
              <button type="button" className="btn btn-secondary" data-dismiss="modal">
                Close
              </button>
            </div>
          </div>
        </div>
      </BootstrapModal>
    </SelfRequestList>
  );
}
