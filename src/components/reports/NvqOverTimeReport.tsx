"use client";

// Replica of /AMSCEB/Report/nvqemployeesovertimepaymentreport. The server builds the table.
import { useState } from "react";
import BootstrapMultiSelect from "@/components/legacy/BootstrapMultiSelect";
import BootstrapSelect from "@/components/legacy/BootstrapSelect";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import MonthPicker from "@/components/legacy/MonthPicker";
import ServerHtml from "@/components/legacy/ServerHtml";
import { amsErrorText } from "@/services/ams/client";
import { getReportsApi } from "@/services/reports/reportsApi";
import type { NvqOverTimeBundle, OverTimeMargin } from "@/types/reports";
import { NestedReportFilters, ReportCard } from "./ReportLayout";
import { compactPrintStyle, exportPrintArea, monthRange, OVER_TIME_MARGINS } from "./reportPage";
import { useLocationFilter, useReportMonth } from "./useReportFilters";

const PAGE_STYLE = compactPrintStyle("tableNVQOTDetails");

export default function NvqOverTimeReport() {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();
  const [month, setMonth] = useReportMonth();
  const [margin, setMargin] = useState<OverTimeMargin>("lessthan80");
  const { locations, locationNames, locationSelect, viewButton } = useLocationFilter();
  const [report, setReport] = useState<NvqOverTimeBundle | null>(null);

  async function view() {
    const range = monthRange(month);
    if (!range) {
      await sweetAlert({ title: "Error", text: "Please select a Month", type: "error" });
      return;
    }
    const result = await ajax(
      getReportsApi().nvqEmployeesOverTime({
        StartDate: range.start,
        EndDate: range.end,
        overTimeMargin: margin,
        locationId: locations,
        locationName: locationNames,
      }),
    );
    if (result.isSuccess) setReport(result.dataBundle);
    else await sweetAlert({ title: "Error", text: amsErrorText(result), type: "error" });
  }

  return (
    <div className="row">
      <style dangerouslySetInnerHTML={{ __html: PAGE_STYLE }} />
      <div className="col-md-12  pad-main">
        <NestedReportFilters title="NVQ EMPLOYEES OVER TIME REPORT">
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
              onClick={() => exportPrintArea("Over TimePayment Of NVQ Employees.xls")}
            >
              Export to Excel
            </button>
          </div>
        </NestedReportFilters>
        <div id="print" className="col-md-12">
          <ReportCard className="portrait-page">
            <ServerHtml className="row mar-bottom-4 portrait-page" id="divUser" html={report?.userHtml} />
          </ReportCard>
          <ReportCard id="dataDatableDiv">
            <ServerHtml
              className="col-md-12  card-sec"
              id="OTDataDiv"
              html={report && `${report.tableData}${report.tableSumData}`}
            />
          </ReportCard>
        </div>
      </div>
    </div>
  );
}
