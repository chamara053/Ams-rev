"use client";

// Configuration/attendaceconfiguration ("Flexible"): designation type, designation and employee
// filters, the employees' attendance configurations, and the edit form for one row ("Single")
// or every ticked row ("Bulk").
import { useEffect, useRef, useState, type MouseEvent } from "react";
import BootstrapDatepicker from "@/components/legacy/BootstrapDatepicker";
import BootstrapModal from "@/components/legacy/BootstrapModal";
import BootstrapMultiSelect from "@/components/legacy/BootstrapMultiSelect";
import BootstrapSelect, { type SelectOption } from "@/components/legacy/BootstrapSelect";
import BootstrapTimepicker from "@/components/legacy/BootstrapTimepicker";
import LegacyDataTable, { type LegacyColumn, type Order } from "@/components/legacy/LegacyDataTable";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import { toYmdSlash } from "@/lib/dates";
import { sanitizeHtml } from "@/lib/sanitize-html";
import { amsPost } from "@/services/ams/client";
import type { AmsResult } from "@/types/ams";

interface DesignationType {
  DESIGNATION_TYPE: string;
  DESIGNATION_TYPE_ID: string;
}
interface Designation {
  DESIGNATION: string;
  DESIGNATION_ID: string;
}
interface Employee {
  USERNAME: string;
  CALLING_NAME: string;
}

/** One <td> of a row the server sends as markup; DataTables keeps the cell's attributes. */
interface Cell {
  html: string;
  className: string;
  align: string | null;
}
interface ConfigurationRow {
  cells: Cell[];
}

const UNCHECKED = '<input type="checkbox" class="record">';
const CHECKED = '<input type="checkbox" class="record" checked="checked">';
const NO_ORDER: Order = [];

const isChecked = (html: string) => {
  const holder = document.createElement("div");
  holder.innerHTML = sanitizeHtml(html);
  return holder.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked ?? false;
};

const HEADERS = [
  '<input name="select_all" id="selectall" value="1" type="checkbox">',
  "Attendance data Id",
  "Employee",
  "In Time",
  "Out Time",
  "Flexible Days For Month",
  "Flexible Threshold",
  "Lunch Period",
  "Short Leaves For Month",
  "HalfDays For Month",
  "Valid From",
  "Valid To",
  "",
];

const COLUMNS: LegacyColumn<ConfigurationRow>[] = HEADERS.map((title, i) => ({
  title,
  titleHtml: i === 0,
  thClassName: i === 1 ? "d-none" : undefined,
  data: (r) => r.cells[i]?.html ?? "",
  cellClass: (_, r) => r.cells[i]?.className || undefined,
  cellAlign: (r) => {
    const align = r.cells[i]?.align;
    return align === "left" || align === "center" || align === "right" ? align : undefined;
  },
  // columnDefs render for column 0: ticked rows order as "1", the rest as "0".
  sortData: i === 0 ? (html: string) => (isChecked(html) ? "1" : "0") : undefined,
}));

/** row.add($(row)): the cells of the <tr> markup the server returns. */
function parseRow(markup: string): ConfigurationRow {
  const table = document.createElement("table");
  table.innerHTML = `<tbody>${sanitizeHtml(markup, "tbody")}</tbody>`;
  const tr = table.tBodies[0].rows[0];
  return {
    cells: tr
      ? Array.from(tr.cells).map((td) => ({ html: td.innerHTML, className: td.className, align: td.getAttribute("align") }))
      : [],
  };
}

interface Form {
  inputId: string;
  inputEmployee: string;
  inputFromTime: string;
  inputToTime: string;
  inputShortLeave: string;
  inputHalfDay: string;
  inputFlexibleThreshold: string;
  inputFlexibleDaysForMonth: string;
  inputLunchPeriod: string;
  inputFromDate: string;
  inputToDate: string;
}

const INITIAL_FORM: Form = {
  inputId: "",
  inputEmployee: "",
  inputFromTime: "08:30:00",
  inputToTime: "17:00:00",
  inputShortLeave: "2",
  inputHalfDay: "2",
  inputFlexibleThreshold: "30",
  inputFlexibleDaysForMonth: "2",
  inputLunchPeriod: "30",
  inputFromDate: "",
  inputToDate: "",
};

/** DisableEnableElements(element, isEnable). */
const enabled = (isEnable: boolean) => ({ disabled: !isEnable, style: { opacity: isEnable ? "1" : "0.5" } });

export default function Flexible() {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();

  const [designationTypes, setDesignationTypes] = useState<SelectOption[]>([]);
  const [designationType, setDesignationType] = useState<string | null>(null);
  const [designations, setDesignations] = useState<SelectOption[]>([]);
  const [designation, setDesignation] = useState<string | null>(null);
  const [employees, setEmployees] = useState<SelectOption[]>([]);
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
  const [viewEnabled, setViewEnabled] = useState(false);
  const [updateEnabled, setUpdateEnabled] = useState(false);

  const [rows, setRows] = useState<ConfigurationRow[] | null>(null);
  const [initKey, setInitKey] = useState(0);
  const [runningTotal, setRunningTotal] = useState(0);
  const tableOrder = useRef<number[]>([]);

  const [form, setForm] = useState<Form>(INITIAL_FORM);
  const [employeeShown, setEmployeeShown] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  // The page's global "status": "Bulk" once Update Data opens the form, and never reset.
  const [status, setStatus] = useState<"Single" | "Bulk">("Single");

  const setField = (field: keyof Form) => (value: string) => setForm((f) => ({ ...f, [field]: value }));

  const errorAlert = (result: AmsResult<unknown>) =>
    sweetAlert({ title: "Error !", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });

  async function loadDesignationTypes() {
    const result = await ajax(amsPost<DesignationType[]>("Configuration/GetAllDesignationsTypes", {}));
    if (!result.isSuccess) return errorAlert(result);
    const options = result.dataBundle.map((t) => ({ value: t.DESIGNATION_TYPE_ID, text: t.DESIGNATION_TYPE }));
    setDesignationTypes(options);
    // A single select picks its first option, which LoadDesignations then reads.
    const first = options[0]?.value ?? null;
    setDesignationType(first);
    loadDesignations(first);
  }

  // Each list is empty when it loads (the page empties it first), so the new options replace it.
  async function loadDesignations(designationTypeId: string | null) {
    const result = await ajax(amsPost<Designation[]>("Configuration/GetAllDesignations", { designationTypeId }));
    if (!result.isSuccess) return errorAlert(result);
    const options = result.dataBundle.map((d) => ({ value: d.DESIGNATION_ID, text: d.DESIGNATION }));
    setDesignations(options);
    const first = options[0]?.value ?? null;
    setDesignation(first);
    loadSubordinates(first);
  }

  async function loadSubordinates(designationId: string | null) {
    setViewEnabled(true);
    const result = await ajax(amsPost<Employee[]>("Configuration/GetAllUersForDesignationId", { designationId }));
    if (!result.isSuccess) return errorAlert(result);
    setEmployees(result.dataBundle.map((e) => ({ value: e.USERNAME, text: `${e.USERNAME}-${e.CALLING_NAME}` })));
  }

  function changeDesignationType(value: string) {
    setDesignationType(value);
    setDesignations([]);
    setDesignation(null);
    setEmployees([]);
    setSelectedEmployees([]);
    loadDesignations(value);
  }

  function changeDesignation(value: string) {
    setDesignation(value);
    setEmployees([]);
    setSelectedEmployees([]);
    loadSubordinates(value);
  }

  async function viewData() {
    setUpdateEnabled(true);
    const result = await ajax(amsPost<string[]>("Configuration/ConfigurationDataRequested", { employeeList: selectedEmployees }));
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
      return;
    }
    setRows(result.dataBundle.map(parseRow));
    setInitKey((k) => k + 1);
  }

  // $("#selectall").click: bound to the header checkbox itself, so it runs before the header
  // cell's own click (which then sorts by the column, as DataTables does).
  useEffect(() => {
    const onClick = (e: Event) => {
      if ((e.target as HTMLElement | null)?.id !== "selectall" || !rows) return;
      const checkAll = runningTotal !== rows.length;
      const next = rows.map((r) => ({
        cells: r.cells.map((cell, i) => (i === 0 ? { ...cell, html: checkAll ? CHECKED : UNCHECKED } : cell)),
      }));
      setRows(next);
      setRunningTotal(next.filter((r) => isChecked(r.cells[0]?.html ?? "")).length);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [rows, runningTotal]);

  function updateData() {
    setField("inputFromDate")(toYmdSlash(new Date()));
    setEmployeeShown(false);
    setModalOpen(true);
    setStatus("Bulk");
  }

  function onCellClick(_row: ConfigurationRow, cell: HTMLTableCellElement, event: MouseEvent<HTMLTableCellElement>) {
    if (!(event.target as HTMLElement).closest(".icon-update-data")) return;
    const text = (i: number) => (cell.parentElement as HTMLTableRowElement).cells[i]?.innerText ?? "";
    setForm({
      inputId: text(1),
      inputEmployee: text(2),
      inputFromTime: text(3),
      inputToTime: text(4),
      inputFlexibleDaysForMonth: text(5),
      inputFlexibleThreshold: text(6),
      inputLunchPeriod: text(7),
      inputShortLeave: text(8),
      inputHalfDay: text(9),
      inputFromDate: text(10),
      inputToDate: text(11),
    });
    setEmployeeShown(true);
    setModalOpen(true);
  }

  /** The fields every submit sends; SHORT_LEAVE_PER_MONTH is read from the half day field, as on the original. */
  const configuration = (id: string, employee: string) => ({
    ATTENDANCE_CONFIGURATION_ID: id,
    EMPLOYEE_NUMBER: employee.split("-")[0],
    IN_TIME: form.inputFromTime,
    OUT_TIME: form.inputToTime,
    SHORT_LEAVE_PER_MONTH: form.inputHalfDay,
    HALF_DAYS_PER_MONTH: form.inputHalfDay,
    FLEXIBLE_THRESHOLD: form.inputFlexibleThreshold,
    FLEXIBLE_DAYS_PER_MONTH: form.inputFlexibleDaysForMonth,
    LUNCH_PERIOD: form.inputLunchPeriod,
    FROM_DTM: form.inputFromDate,
    TO_DTM: form.inputToDate,
  });

  async function submit() {
    const formData = new FormData();
    let result: AmsResult<unknown>;
    if (status === "Single") {
      formData.append("configurationDic", JSON.stringify(configuration(form.inputId, form.inputEmployee)));
      result = await ajax(amsPost<unknown>("Configuration/SubmitConfigurationData", formData));
      if (result.isSuccess) await sweetAlert({ title: "Success", text: "Updated Sucessfully", type: "success" });
    } else {
      if (!rows) return;
      // dataTableMain.rows().every(): the rows in the table's current order.
      const list = tableOrder.current
        .map((i) => rows[i])
        .filter((r) => r && isChecked(r.cells[0]?.html ?? ""))
        .map((r) => configuration(r.cells[1]?.html ?? "", r.cells[2]?.html ?? ""));
      formData.append("ConfigurationDataList", JSON.stringify(list));
      result = await ajax(amsPost<unknown>("Configuration/SubmitBulkConfigurationData", formData));
      if (result.isSuccess) await sweetAlert({ title: "Success!", text: "Updated Sucessfully", type: "success" });
    }
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
    }
    window.location.reload();
  }

  const numberField = (field: keyof Form, label: string, placeholder: string) => (
    <div className="col-md-4 pad-form-data">
      <div className="form-group">
        <label htmlFor={field}>{label}</label>
        <input
          type="number"
          className="form-control"
          id={field}
          value={form[field]}
          placeholder={placeholder}
          onChange={(e) => setField(field)(e.target.value)}
        />
      </div>
    </div>
  );

  const timeField = (field: "inputFromTime" | "inputToTime", label: string, placeholder: string) => (
    <div className="col-md-4 pad-form-data">
      <div className="form-group">
        <label htmlFor={field}>{label}</label>
        <BootstrapTimepicker
          type="text"
          readOnly
          className="form-control timepicker"
          id={field}
          placeholder={placeholder}
          value={form[field]}
          onChange={setField(field)}
        />
      </div>
    </div>
  );

  const dateField = (field: "inputFromDate" | "inputToDate", label: string, placeholder: string) => (
    <div className="col-md-4 pad-form-data">
      <div className="form-group">
        <label htmlFor={field}>{label}</label>
        <BootstrapDatepicker
          type="text"
          readOnly
          className="form-control datepicker"
          id={field}
          placeholder={placeholder}
          format="yyyy/mm/dd"
          value={form[field]}
          onChange={setField(field)}
        />
      </div>
    </div>
  );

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
                        <div className="col-md-12">
                          <h5>FLEXIBLE CONFIGURATION</h5>
                        </div>
                      </div>
                      <hr className="mar-hr" />
                      <div className="row mar-bottom-4">
                        <div className="col-md-4 pad-dash">
                          <BootstrapSelect
                            id="optionDesignationTypes"
                            options={designationTypes}
                            value={designationType}
                            onChange={changeDesignationType}
                            onShow={() => {
                              if (designationTypes.length === 0) loadDesignationTypes();
                            }}
                          />
                        </div>
                        <div className="col-md-3 pad-dash">
                          <BootstrapSelect
                            id="optionDesignation"
                            options={designations}
                            value={designation}
                            onChange={changeDesignation}
                          />
                        </div>
                        <div className="col-md-3 pad-dash">
                          <BootstrapMultiSelect
                            id="optionUsers"
                            groups={[{ label: null, options: employees }]}
                            value={selectedEmployees}
                            onChange={setSelectedEmployees}
                          />
                        </div>

                        <div className="col-md-2 pad-dash">
                          <button
                            type="button"
                            id="buttonViewData"
                            className="btn btn-outline-success w-100"
                            onClick={viewData}
                            {...enabled(viewEnabled)}
                          >
                            View Data
                          </button>
                        </div>
                        <div className="col-md-2 pad-dash">
                          <button
                            type="button"
                            id="buttonCreateNew"
                            className="btn btn-outline-info w-100"
                            onClick={updateData}
                            {...enabled(updateEnabled)}
                          >
                            Update Data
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
                        dom="lfrtip"
                        initialOrder={NO_ORDER}
                        source="added"
                        currentOrderRef={tableOrder}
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
        id="modalAddElement"
        labelledBy="modalRequestDetailsLabel"
        open={modalOpen}
        onClose={() => setModalOpen(false)}
      >
        <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
          <div className="modal-content min-height-70 min-width-70">
            <div className="modal-header modal-header-success">
              <h5 className="modal-title">Attendace Configuration Edit</h5>
              <button type="button" className="close" data-dismiss="modal" aria-label="Close">
                <span aria-hidden="true">&times;</span>
              </button>
            </div>
            <div className="modal-body min-height-70">
              <div className="row">
                <div className="col-md-12">
                  <div className="row">
                    <div className="col-md-4 pad-form-data d-none">
                      <div className="form-group">
                        <label htmlFor="inputId">Configiration ID</label>
                        <input type="text" readOnly className="form-control" id="inputId" placeholder="inputId" disabled value={form.inputId} />
                      </div>
                    </div>
                    <div className="col-md-4 pad-form-data" id="employeeDiv" style={employeeShown ? undefined : { display: "none" }}>
                      <div className="form-group">
                        <label htmlFor="inputEmployee">Employee</label>
                        <input
                          type="text"
                          readOnly
                          className="form-control"
                          id="inputEmployee"
                          placeholder="Employee"
                          disabled
                          value={form.inputEmployee}
                        />
                      </div>
                    </div>
                    {timeField("inputFromTime", "In time", "Start")}
                    {timeField("inputToTime", "Out time", "End")}
                    {numberField("inputShortLeave", "Short Leave For Month", "ShortLeave")}
                    {numberField("inputHalfDay", "Half Days For Month", "HalfDay")}
                    {numberField("inputFlexibleThreshold", "Flexible Threshold", "Flexible Threshold")}
                    {numberField("inputFlexibleDaysForMonth", "Flexible Days For Month", "Flexible Days")}
                    {numberField("inputLunchPeriod", "Lunch Period", "Lunch Period")}
                    {dateField("inputFromDate", "From date", "Start")}
                    {dateField("inputToDate", "To date", "End")}
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button id="buttonSubmit" className="btn btn-outline-success" data-dismiss="modal" onClick={submit}>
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
