"use client";

// Replica of /AMSCEB/Report/casualemployeesovertimepaymentreport.
import { useState } from "react";
import BootstrapMultiSelect from "@/components/legacy/BootstrapMultiSelect";
import BootstrapSelect from "@/components/legacy/BootstrapSelect";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import MonthPicker from "@/components/legacy/MonthPicker";
import ServerHtml from "@/components/legacy/ServerHtml";
import { amsErrorText } from "@/services/ams/client";
import { getReportsApi } from "@/services/reports/reportsApi";
import type { EmployeeOverTimeRow, OverTimeMargin } from "@/types/reports";
import { NestedReportFilters, ReportCard } from "./ReportLayout";
import { exportPrintArea, FULL_PAGE_PRINT_STYLE, monthRange, OVER_TIME_MARGINS } from "./reportPage";
import ReportTable, { type ReportColumn, type ReportHeaderCell, type ReportTableData } from "./ReportTable";
import { useLocationFilter, useReportMonth } from "./useReportFilters";

const HEADER: ReportHeaderCell[][] = [
  [
    { text: "SERIAL NUMBER" },
    { text: "EPF NUMBER" },
    { text: "NAME" },
    { text: "DESIGNATION" },
    { text: "WORKING DAYS" },
    { text: "TOTAL OT (HRS)" },
  ],
];

const COLUMNS: ReportColumn<EmployeeOverTimeRow>[] = [
  { data: "serialNumber" },
  { data: "serviceNumber" },
  { data: "name" },
  { data: "designation" },
  { data: "workingDays" },
  { data: "totalHrs" },
];

export default function CasualOverTimeReport() {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();
  const [month, setMonth] = useReportMonth();
  const [margin, setMargin] = useState<OverTimeMargin>("lessthan80");
  const { locations, locationSelect, viewButton } = useLocationFilter();
  const [table, setTable] = useState<ReportTableData<EmployeeOverTimeRow> | null>(null);
  const [userHtml, setUserHtml] = useState("");

  async function view() {
    const range = monthRange(month);
    if (!range) {
      await sweetAlert({ title: "Error", text: "Please select a Month", type: "error" });
      return;
    }
    const result = await ajax(
      getReportsApi().casualEmployeesOverTime({
        StartDate: range.start,
        EndDate: range.end,
        overTimeMargin: margin,
        locationId: locations,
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
      <style dangerouslySetInnerHTML={{ __html: FULL_PAGE_PRINT_STYLE }} />
      <div className="col-md-12  pad-main">
        <NestedReportFilters title="CASUAL EMPLOYEES OVER TIME REPORT">
          <div className="col-md-3 pad-dash">
            <MonthPicker type="text" readOnly className="form-control" id="inputMonth" placeholder="Month" value={month} onChange={setMonth} />
          </div>
          <div className="col-md-3 pad-dash">
            <BootstrapSelect
              id="optionOverTimeMargin"
              options={OVER_TIME_MARGINS}
              value={margin}
              onChange={(value) => setMargin(value as OverTimeMargin)}
            />
          </div>
          <div className="col-md-3 pad-dash">
            <BootstrapMultiSelect {...locationSelect} />
          </div>
          <div className="col-md-3 pad-dash offset-5">
            <button type="button" id="buttonViewData" className="btn btn-outline-info w-100" {...viewButton} onClick={view}>
              View
            </button>
          </div>
          <div className="col-md-2 pad-dash">
            <button type="button" id="buttonPrintData" className="btn btn-outline-success w-100" onClick={() => window.print()}>
              Confirm &amp; Print
            </button>
          </div>
          <div className="col-md-2 pad-dash">
            <button
              type="button"
              id="btnExport"
              className="btn btn-outline-warning w-100"
              onClick={() => exportPrintArea("Over Time Payment Of Casual Employees.xls")}
            >
              Export to Excel
            </button>
          </div>
        </NestedReportFilters>
        <div id="print">
          <ReportCard className="portrait-page">
            <ServerHtml className="row mar-bottom-4 portrait-page" id="divUser" html={userHtml} />
          </ReportCard>
          <ReportCard>
            <ReportTable
              className="table table-bordered privilege-table-main portrait-page"
              fullWidth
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
