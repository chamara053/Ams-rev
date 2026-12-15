"use client";

// Replica of /AMSCEB/Report/overtimepaymentreport.
// We send the 1st of the month; the server returns the 16th to the 15th of the next month.
import { useState } from "react";
import BootstrapMultiSelect from "@/components/legacy/BootstrapMultiSelect";
import BootstrapSelect from "@/components/legacy/BootstrapSelect";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import MonthPicker from "@/components/legacy/MonthPicker";
import ServerHtml from "@/components/legacy/ServerHtml";
import { amsErrorText } from "@/services/ams/client";
import { getReportsApi } from "@/services/reports/reportsApi";
import type { EmployeeOverTimeRow, OverTimeMargin } from "@/types/reports";
import { ReportCard, ReportFilters } from "./ReportLayout";
import { ALL_EMPLOYEES_STYLE, exportPrintArea, monthRange, OVER_TIME_MARGINS } from "./reportPage";
import ReportTable, { type ReportColumn, type ReportHeaderCell, type ReportTableData } from "./ReportTable";
import { useDesignationFilters, useReportMonth } from "./useReportFilters";

const HEADER: ReportHeaderCell[][] = [
  [
    { text: "SERIAL NUMBER", rowSpan: 2 },
    { text: "NAME", rowSpan: 2 },
    { text: "DESIGNATION", rowSpan: 2 },
    { text: "EPF NO", rowSpan: 2 },
    { text: "TOTAL OT (HRS)", rowSpan: 2 },
    { text: "OT DONE ON SAT & WORKING DAYS  (HRS)", rowSpan: 2 },
    { text: "OT DONE ON SUNDAYS", colSpan: 2 },
    { text: "OT DONE ON PUBLIC HOLIDAYS", colSpan: 2 },
    { text: "OT DONE ON STATUTORY HOLIDAYS", colSpan: 2 },
    { text: "BILL NO", rowSpan: 2 },
  ],
  [{ text: "DAYS" }, { text: "HRS" }, { text: "DAYS" }, { text: "HRS" }, { text: "DAYS" }, { text: "HRS" }],
];

const COLUMNS: ReportColumn<EmployeeOverTimeRow>[] = [
  { data: "serialNumber" },
  { data: "name" },
  { data: "designation" },
  { data: "serviceNumber" },
  { data: "totalHrs" },
  { data: "normalOT" },
  { data: "sundayHPay" },
  { data: "sundayOT" },
  { data: "publicHPay" },
  { data: "publicOT" },
  { data: "declaredHPay" },
  { data: "declaredOT" },
  { data: "billNo" },
];

export default function OverTimeReport() {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();
  const [month, setMonth] = useReportMonth();
  const { designations, typeSelect, designationSelect } = useDesignationFilters();
  const [margin, setMargin] = useState<OverTimeMargin>("lessthan80");
  const [table, setTable] = useState<ReportTableData<EmployeeOverTimeRow> | null>(null);
  const [userHtml, setUserHtml] = useState("");

  async function view() {
    const range = monthRange(month);
    if (!range) {
      await sweetAlert({ title: "Error", text: "Please select a Date", type: "error" });
      return;
    }
    const result = await ajax(
      getReportsApi().allEmployeesOverTime({
        StartDate: range.start,
        overTimeMargin: margin,
        designationList: designations,
      }),
    );
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error", text: amsErrorText(result), type: "error" });
      return;
    }
    setTable({ rows: result.dataBundle.tableData, sumHtml: result.dataBundle.tableSumData });
    setUserHtml(result.dataBundle.userHtml);
  }

  return (
    <div className="row">
      <style dangerouslySetInnerHTML={{ __html: ALL_EMPLOYEES_STYLE }} />
      <div className="col-md-12  pad-main">
        <ReportFilters title="EMPLOYEES OVER TIME REPORT">
          <div className="col-md-3 pad-dash">
            <MonthPicker type="text" readOnly className="form-control" id="inputMonth" placeholder="Month" value={month} onChange={setMonth} />
          </div>
          <div className="col-md-3 pad-dash">
            <BootstrapMultiSelect {...typeSelect} />
          </div>
          <div className="col-md-3 pad-dash">
            <BootstrapMultiSelect {...designationSelect} />
          </div>
          <div className="col-md-3 pad-dash">
            <BootstrapSelect
              id="optionOverTimeMargin"
              options={OVER_TIME_MARGINS}
              value={margin}
              onChange={(value) => setMargin(value as OverTimeMargin)}
            />
          </div>
          <div className="col-md-3 pad-dash offset-5">
            <button type="button" id="buttonViewData" className="btn btn-outline-info w-100" onClick={view}>
              View
            </button>
          </div>
          <div className="col-md-2 pad-dash">
            <button type="button" id="buttonPrint" className="btn btn-outline-success w-100" onClick={() => window.print()}>
              Confirm &amp; Print
            </button>
          </div>
          <div className="col-md-2 pad-dash">
            <button
              type="button"
              id="btnExport"
              className="btn btn-outline-warning w-100"
              onClick={() => exportPrintArea("Employee Over Time Report.xls")}
            >
              Export to Excel
            </button>
          </div>
        </ReportFilters>
        <div id="print">
          <ReportCard className="portrait-page">
            <ServerHtml className="row mar-bottom-4 portrait-page" id="divUser" html={userHtml} />
          </ReportCard>
          <ReportCard>
            <ReportTable
              className="table table-bordered privilege-table-main portrait-page"
              fullWidth
              theadClassName="font-12"
              header={HEADER}
              columns={COLUMNS}
              data={table}
            />
          </ReportCard>
        </div>
      </div>
    </div>
  );
}
