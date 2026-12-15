"use client";

// Replica of /AMSCEB/Report/skilledemployeesovertimepaymentreport.
import { useState } from "react";
import BootstrapSelect, { type SelectOption } from "@/components/legacy/BootstrapSelect";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import MonthPicker from "@/components/legacy/MonthPicker";
import ServerHtml from "@/components/legacy/ServerHtml";
import { amsErrorText } from "@/services/ams/client";
import { getReportsApi } from "@/services/reports/reportsApi";
import type { OverTimeRow } from "@/types/reports";
import { NestedReportFilters, ReportCard } from "./ReportLayout";
import { compactPrintStyle, exportPrintArea, monthRange } from "./reportPage";
import ReportTable, { type ReportColumn, type ReportHeaderCell, type ReportTableData } from "./ReportTable";
import { useLoadErrorAlert, useReportMonth } from "./useReportFilters";

const PAGE_STYLE = compactPrintStyle("tableMain");

const HEADER: ReportHeaderCell[][] = [
  [{ text: "DATE" }, { text: "In TIME" }, { text: "OUT TIME" }, { text: "OT HRS" }, { text: "REASON" }],
];

const COLUMNS: ReportColumn<OverTimeRow>[] = [
  { data: "date" },
  { data: "inTime" },
  { data: "outTime" },
  { data: "othrs" },
  { data: "reason" },
];

export default function SkilledOverTimeReport() {
  const api = getReportsApi();
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();
  const loadErrorAlert = useLoadErrorAlert();

  const [designationTypes, setDesignationTypes] = useState<SelectOption[]>([]);
  const [designationType, setDesignationType] = useState<string | null>(null);
  const [designations, setDesignations] = useState<SelectOption[]>([]);
  const [designation, setDesignation] = useState<string | null>(null);
  const [users, setUsers] = useState<SelectOption[]>([]);
  const [employee, setEmployee] = useState<string | null>(null);
  const [month, setMonth] = useReportMonth();
  const [table, setTable] = useState<ReportTableData<OverTimeRow> | null>(null);
  const [title, setTitle] = useState("");
  const [userHtml, setUserHtml] = useState("");
  const [approvalHtml, setApprovalHtml] = useState("");

  // Each list picks its first option, and that choice loads the next list.
  async function loadDesignationTypes() {
    const result = await ajax(api.designationTypes());
    if (!result.isSuccess) return loadErrorAlert(result);
    const options = result.dataBundle.map((t) => ({ value: t.DESIGNATION_TYPE_ID, text: t.DESIGNATION_TYPE }));
    const first = options[0]?.value ?? null;
    setDesignationTypes(options);
    setDesignationType(first);
    loadDesignations(first);
  }

  async function loadDesignations(typeId: string | null) {
    const result = await ajax(api.designationsOfType(typeId));
    if (!result.isSuccess) return loadErrorAlert(result);
    const options = result.dataBundle.map((d) => ({ value: d.DESIGNATION_ID, text: d.DESIGNATION }));
    const first = options[0]?.value ?? null;
    setDesignations(options);
    setDesignation(first);
    loadUsers(first);
  }

  async function loadUsers(designationId: string | null) {
    const result = await ajax(api.usersOfDesignation(designationId));
    if (!result.isSuccess) return loadErrorAlert(result);
    const options = result.dataBundle.map((u) => ({ value: u.USERNAME, text: `${u.USERNAME}-${u.CALLING_NAME}` }));
    setUsers(options);
    setEmployee(options[0]?.value ?? null);
  }

  function clearUsers() {
    setUsers([]);
    setEmployee(null);
  }

  function changeDesignationType(value: string) {
    setDesignationType(value);
    setDesignations([]);
    setDesignation(null);
    clearUsers();
    loadDesignations(value);
  }

  function changeDesignation(value: string) {
    setDesignation(value);
    clearUsers();
    loadUsers(value);
  }

  async function view() {
    if (employee === null) {
      await sweetAlert({ title: "Error", text: "Please select an Employee", type: "error" });
      return;
    }
    const range = monthRange(month);
    if (!range) {
      await sweetAlert({ title: "Error", text: "Please select a Month", type: "error" });
      return;
    }
    const result = await ajax(api.skilledEmployeeOverTime({ employeeNumber: employee, StartDate: range.start }));
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error", text: amsErrorText(result), type: "error" });
      return;
    }
    const data = result.dataBundle;
    setTable({ rows: data.tableData, sumHtml: data.tableSumData });
    setTitle(`${designations.find((d) => d.value === designation)?.text ?? ""} Employee Overtime Report`);
    setUserHtml(data.userHtml ?? "");
    setApprovalHtml(data.bottomDetails ?? "");
  }

  return (
    <div className="row">
      <style dangerouslySetInnerHTML={{ __html: PAGE_STYLE }} />
      <div className="col-md-12  pad-main">
        <NestedReportFilters title="SKILLED EMPLOYEES OVER TIME REPORT">
          <div className="col-md-3 pad-dash">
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
            <BootstrapSelect id="optionDesignation" options={designations} value={designation} onChange={changeDesignation} />
          </div>
          <div className="col-md-3 pad-dash">
            <BootstrapSelect id="optionUsers" options={users} value={employee} onChange={setEmployee} />
          </div>
          <div className="col-md-3 pad-dash">
            <MonthPicker type="text" readOnly className="form-control" id="inputMonth" placeholder="Month" value={month} onChange={setMonth} />
          </div>
          <div className="col-md-3 pad-dash offset-5">
            <button type="button" id="buttonViewData" className="btn btn-outline-info w-100" onClick={view}>
              View
            </button>
          </div>
          <div className="col-md-2 pad-dash">
            <button
              type="button"
              id="buttonPrintData"
              className="btn btn-outline-success w-100"
              disabled={!table}
              style={{ opacity: table ? "1" : "0.5" }}
              onClick={() => window.print()}
            >
              Confirm &amp; Print
            </button>
          </div>
          <div className="col-md-2 pad-dash">
            <button
              type="button"
              id="btnExport"
              className="btn btn-outline-warning w-100"
              onClick={() => exportPrintArea("Skilled Employee Over Time Report.xls")}
            >
              Export to Excel
            </button>
          </div>
        </NestedReportFilters>
        <div id="print" className="col-md-12">
          <div className="col-md-12 pad-dash   card-sec-report">
            <div className="row">
              <div className="col-md-12 dash-inner main-nav-border landscape-page">
                <div className="row mar-bottom-4">
                  <div className="col-md-10 text-center">
                    <div className="row">
                      <div className="col">
                        <h5>Ceylon Electricity Board Area office - Narammala</h5>
                      </div>
                    </div>
                    <div className="row">
                      <div className="col">
                        <h5 id="title">{title}</h5>
                      </div>
                    </div>
                  </div>
                </div>
                <ServerHtml id="divUser" className="text-center" html={userHtml} />
              </div>
            </div>
          </div>
          <ReportCard id="dataDatableDiv">
            <ReportTable
              className="table table-bordered privilege-table-main landscape-page text-center zero-padding-table"
              fullWidth
              header={HEADER}
              columns={COLUMNS}
              data={table}
            />
            <ServerHtml id="divApprovalData" html={approvalHtml} />
          </ReportCard>
        </div>
      </div>
    </div>
  );
}
