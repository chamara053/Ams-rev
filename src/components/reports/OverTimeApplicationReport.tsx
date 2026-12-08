"use client";

// Replica of /AMSCEB/Report/overtimepaymentApplication.
// We send the 1st of the month; the server returns the 16th to the 15th of the next month.
import { useEffect, useRef, useState } from "react";
import { getReportsApi } from "@/services/reports/reportsApi";
import type { OverTimeRow } from "@/types/reports";
import { parseMonthYear, pad2, toYmdSlash } from "@/lib/reports/dates";
import BootstrapSelect, { type SelectOption } from "./legacy/BootstrapSelect";
import MonthPicker from "./legacy/MonthPicker";
import { useAjax, useSweetAlert } from "./legacy/LegacyRuntime";
import { DT_TABLE_CLASS, dtRowClass, useRowsAfterTbody } from "./legacy/dataTable";

// Copied as-is from the original page.
const PAGE_STYLE = `
  /*  .landscape-page {
        page: orientation-landscape;
    }

    .portrait-page {
        page: orientation-portrait;
    }

    @page orientation-portrait {
        size: A4 portrait;
    }

    @page orientation-landscape {
        size: A4 landscape;
    }
    */


    @media screen {
        #printSection {
            display: none;
        }
    }

    @media print {
        body * {
            visibility: hidden;
            margin: 0px;
            size: A4; /* DIN A4 standard, Europe */
            margin: 0;
        }


        #print, #print * {
            visibility: visible;
            height: auto !important;
            overflow-x: visible !important;
        }

        #print {
            position: absolute;
            left: 0;
            top: 0;
        }

        #tableMain{
            border: 0px;
            border-collapse: collapse;
            border-spacing: 0px;
            padding: 0px;
            margin: 0;
        }

            #tableMain td, #tableMain th {
                padding: 0px;
                margin: 0;
            }
    }
`;

const COLUMNS: (keyof OverTimeRow)[] = ["date", "inTime", "outTime", "othrs", "reason"];

const html = (value: string | null | undefined) => ({ __html: value ?? "" });

export default function OverTimeApplicationReport() {
  const api = getReportsApi();
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();

  const [users, setUsers] = useState<SelectOption[]>([]);
  const [employee, setEmployee] = useState<string | null>(null);
  const [month, setMonth] = useState("");
  const [rows, setRows] = useState<OverTimeRow[] | null>(null);
  const [sumHtml, setSumHtml] = useState<string | null>(null);
  const [userHtml, setUserHtml] = useState("");
  const [approvalHtml, setApprovalHtml] = useState("");
  const [printDisabled, setPrintDisabled] = useState(true);
  const tableRef = useRef<HTMLTableElement>(null);

  useRowsAfterTbody(tableRef, sumHtml);

  useEffect(() => {
    let cancelled = false;
    const d = new Date();
    const t = setTimeout(() => setMonth(`${pad2(d.getMonth() + 1)}/${d.getFullYear()}`), 0);
    // The original selects each user in turn, so the last one ends up selected.
    ajax(api.loadUserData())
      .then(async (result) => {
        if (cancelled) return;
        if (result.isSuccess) {
          const list = result.dataBundle;
          setUsers(list.map((u) => ({ value: u.USERNAME, text: `${u.USERNAME}-${u.CALLING_NAME}`, subtext: u.DESIGNATION })));
          if (list.length > 0) setEmployee(list[list.length - 1].USERNAME);
        } else {
          await sweetAlert({ title: "Error !", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
        }
      })
      .catch((e) => window.alert(String(e)));
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const view = async () => {
    if (employee === null) {
      await sweetAlert({ title: "Error", text: "Please select an Employee", type: "error" });
      return;
    }
    if (month === "") {
      await sweetAlert({ title: "Error", text: "Please select a Month", type: "error" });
      return;
    }
    const date = parseMonthYear(month);
    if (!date) return;
    const sDate = toYmdSlash(new Date(date.getFullYear(), date.getMonth(), 1));
    try {
      const result = await ajax(api.otDataRequested({ employeeNumber: employee, StartDate: sDate }));
      if (result.isSuccess) {
        const data = result.dataBundle;
        setRows(data.tableData);
        setSumHtml(data.tableSumData);
        setPrintDisabled(false);
        // The server doesn't send userHtml for this report, so this block stays empty.
        setUserHtml(data.userHtml ?? "");
        setApprovalHtml(data.bottomDetails ?? "");
      } else {
        await sweetAlert({ title: "Error", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
      }
    } catch (e) {
      window.alert(String(e));
    }
  };

  const initialised = rows !== null;
  const thClass = `text-center${initialised ? " sorting_disabled" : ""}`;

  const table = (
    <table
      ref={tableRef}
      id="tableMain"
      className={`table table-bordered privilege-table-main landscape-page text-center${initialised ? ` ${DT_TABLE_CLASS}` : ""}`}
      style={{ width: "100%" }}
      role={initialised ? "grid" : undefined}
    >
      <thead>
        <tr role={initialised ? "row" : undefined}>
          <th className={thClass}>DATE</th>
          <th className={thClass}>In TIME</th>
          <th className={thClass}>OUT TIME</th>
          <th className={thClass}>OT HRS</th>
          <th className={thClass}>REASON</th>
        </tr>
      </thead>
      <tbody>
        {rows?.length === 0 && (
          <tr className="odd">
            <td valign="top" colSpan={5} className="dataTables_empty">
              No data available in table
            </td>
          </tr>
        )}
        {rows?.map((r, i) => (
          <tr key={`${r.date}-${i}`} role="row" className={dtRowClass(i)}>
            {COLUMNS.map((k) => (
              <td key={k} dangerouslySetInnerHTML={html(r[k])} />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );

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
                              disabled={printDisabled}
                              style={{ opacity: printDisabled ? "0.5" : "1" }}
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
                    <img className="img-id-back" src="/reports/images/logo.png" width="50%" style={{ width: "50%" }} />
                  </div>
                  <div className="col-md-10 offset-1">
                    <div className="row">
                      <div className="col">
                        <h5>Ceylon Electricity Board Area office - Narammala</h5>
                      </div>
                    </div>
                  </div>
                </div>
                <div id="divUser" dangerouslySetInnerHTML={html(userHtml)} />
              </div>
            </div>
          </div>
          <div className="row">
            <div className="col-md-12  card-sec-report">
              <div className="row mar-dash">
                <div className="col-md-12 pad-dash">
                  <div className="row">
                    <div className="col-md-12 dash-inner main-nav-border" id="dataDatableDiv">
                      {initialised ? (
                        <div id="tableMain_wrapper" className="dataTables_wrapper no-footer">
                          {table}
                        </div>
                      ) : (
                        table
                      )}
                      <div id="divApprovalData" dangerouslySetInnerHTML={html(approvalHtml)} />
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
