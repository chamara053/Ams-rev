"use client";

// Replica of /AMSCEB/Report/overtimepaymentApplication.
// We send the 1st of the month; the server returns the 16th to the 15th of the next month.
import { amsErrorText } from "@/services/ams/client";
import { useEffect, useState } from "react";
import { getReportsApi } from "@/services/reports/reportsApi";
import type { OverTimeRow } from "@/types/reports";
import BootstrapSelect, { type SelectOption } from "@/components/legacy/BootstrapSelect";
import MonthPicker from "@/components/legacy/MonthPicker";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import ServerHtml from "@/components/legacy/ServerHtml";
import { compactPrintStyle, monthRange } from "./reportPage";
import ReportTable, { type ReportColumn, type ReportHeaderCell, type ReportTableData } from "./ReportTable";
import { useReportMonth } from "./useReportFilters";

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

export default function OverTimeApplicationReport() {
  const api = getReportsApi();
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();

  const [users, setUsers] = useState<SelectOption[]>([]);
  const [employee, setEmployee] = useState<string | null>(null);
  const [month, setMonth] = useReportMonth();
  const [table, setTable] = useState<ReportTableData<OverTimeRow> | null>(null);
  const [userHtml, setUserHtml] = useState("");
  const [approvalHtml, setApprovalHtml] = useState("");

  useEffect(() => {
    let cancelled = false;
    // The original selects each user in turn, so the last one ends up selected.
    ajax(api.loadUserData()).then(async (result) => {
      if (cancelled) return;
      if (!result.isSuccess) {
        await sweetAlert({ title: "Error !", text: amsErrorText(result), type: "error" });
        return;
      }
      const list = result.dataBundle;
      setUsers(list.map((u) => ({ value: u.USERNAME, text: `${u.USERNAME}-${u.CALLING_NAME}`, subtext: u.DESIGNATION })));
      if (list.length > 0) setEmployee(list[list.length - 1].USERNAME);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const view = async () => {
    if (employee === null) {
      await sweetAlert({ title: "Error", text: "Please select an Employee", type: "error" });
      return;
    }
    const range = monthRange(month);
    if (!range) {
      await sweetAlert({ title: "Error", text: "Please select a Month", type: "error" });
      return;
    }
    const result = await ajax(api.otDataRequested({ employeeNumber: employee, StartDate: range.start }));
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error", text: amsErrorText(result), type: "error" });
      return;
    }
    const data = result.dataBundle;
    setTable({ rows: data.tableData, sumHtml: data.tableSumData });
    // The server doesn't send userHtml for this report, so this block stays empty.
    setUserHtml(data.userHtml ?? "");
    setApprovalHtml(data.bottomDetails ?? "");
  };

  return (
    <div className="row">
      <style dangerouslySetInnerHTML={{ __html: PAGE_STYLE }} />
      <div className="col-md-12  pad-main">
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
                            <h5>OVER TIME PAYMENT</h5>
                          </div>
                        </div>
                        <hr className="mar-hr" />
                        <div className="row mar-bottom-4">
                          <div className="col-md-3 pad-dash">
                            <BootstrapSelect id="optionUsers" options={users} value={employee} onChange={setEmployee} />
                          </div>
                          <div className="col-md-2 pad-dash">
                            <MonthPicker type="text" readOnly className="form-control" id="inputMonth" placeholder="Month" value={month} onChange={setMonth} />
                          </div>
                          <div className="col-md-2 pad-dash">
                            <button type="button" id="buttonViewData" className="btn btn-outline-info w-100" onClick={view}>
                              View
                            </button>
                          </div>
                          <div className="col-md-2 pad-dash offset-3">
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
                        </div>
                        <div className="row" id="divLeaveHtml"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div id="print" className="col-md-12">
          <div className="col-md-12 pad-dash   card-sec-report">
            <div className="row">
              <div className="col-md-12 dash-inner main-nav-border landscape-page">
                <div className="row mar-bottom-4">
                  <div className="col-md-1 pad-dash centered">
                    {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
                    <img className="img-id-back" src="/ams/images/logo.png" width="50%" style={{ width: "50%" }} />
                  </div>
                  <div className="col-md-10 offset-1">
                    <div className="row">
                      <div className="col">
                        <h5>Ceylon Electricity Board Area office - Narammala</h5>
                      </div>
                    </div>
                  </div>
                </div>
                <ServerHtml id="divUser" html={userHtml} />
              </div>
            </div>
          </div>
          <div className="row">
            <div className="col-md-12  card-sec-report">
              <div className="row mar-dash">
                <div className="col-md-12 pad-dash">
                  <div className="row">
                    <div className="col-md-12 dash-inner main-nav-border" id="dataDatableDiv">
                      <ReportTable
                        className="table table-bordered privilege-table-main landscape-page text-center"
                        fullWidth
                        header={HEADER}
                        columns={COLUMNS}
                        data={table}
                      />
                      <ServerHtml id="divApprovalData" html={approvalHtml} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
