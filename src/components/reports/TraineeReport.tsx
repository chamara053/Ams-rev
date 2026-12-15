"use client";

// Replica of /AMSCEB/Report/traineemployeepaymentreport.
import { useState } from "react";
import BootstrapMultiSelect from "@/components/legacy/BootstrapMultiSelect";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import MonthPicker from "@/components/legacy/MonthPicker";
import ServerHtml from "@/components/legacy/ServerHtml";
import { amsErrorText } from "@/services/ams/client";
import { getReportsApi } from "@/services/reports/reportsApi";
import type { TraineePaymentRow } from "@/types/reports";
import { NestedReportFilters, ReportCard } from "./ReportLayout";
import { FULL_PAGE_PRINT_STYLE, monthRange } from "./reportPage";
import ReportTable, { type ReportColumn, type ReportHeaderCell, type ReportTableData } from "./ReportTable";
import { useLocationFilter, useReportMonth } from "./useReportFilters";

const HEADER: ReportHeaderCell[][] = [
  [
    { text: "SERIAL NUMBER" },
    { text: "EPF NUMBER" },
    { text: "NAME" },
    { text: "WORKING DAYS" },
    { text: "DAILY PAYMENT (RS:)" },
    { text: "TOTAL PAYMENT (RS:)" },
    { text: "SIGNATURE" },
  ],
];

const COLUMNS: ReportColumn<TraineePaymentRow>[] = [
  { data: "serialNumber" },
  { data: "serviceNumber" },
  { data: "name" },
  { data: "workingDays" },
  { data: "dailyPayment" },
  { data: "totalPayment" },
  { data: "signature" },
];

export default function TraineeReport() {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();
  const [month, setMonth] = useReportMonth();
  const { locations, locationSelect, viewButton } = useLocationFilter();
  const [table, setTable] = useState<ReportTableData<TraineePaymentRow> | null>(null);
  const [userHtml, setUserHtml] = useState("");

  async function view() {
    const range = monthRange(month);
    if (!range) {
      await sweetAlert({ title: "Error", text: "Please select a Month", type: "error" });
      return;
    }
    const result = await ajax(
      getReportsApi().traineePayments({ StartDate: range.start, EndDate: range.end, locationId: locations }),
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
        <NestedReportFilters title="TRAINEE EMPLOYEES PAYMENT REPORT">
          <div className="col-md-3 pad-dash">
            <MonthPicker type="text" readOnly className="form-control" id="inputMonth" placeholder="Month" value={month} onChange={setMonth} />
          </div>
          <div className="col-md-3 pad-dash">
            <BootstrapMultiSelect {...locationSelect} />
          </div>
          <div className="col-md-3 pad-dash offset-6">
            <button type="button" id="buttonViewData" className="btn btn-outline-info w-100" {...viewButton} onClick={view}>
              View
            </button>
          </div>
          <div className="col-md-3 pad-dash">
            <button type="button" id="buttonPrintData" className="btn btn-outline-success w-100" onClick={() => window.print()}>
              Confirm &amp; Print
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
