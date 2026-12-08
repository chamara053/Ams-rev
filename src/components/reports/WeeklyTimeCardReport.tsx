"use client";

// Replica of /AMSCEB/Report/weeklytimecardreport.
// Employees load the first time the dropdown opens, and "Start" only allows the 1st or 16th.
import { useEffect, useRef, useState } from "react";
import { getReportsApi } from "@/services/reports/reportsApi";
import type { WeeklyTimeCardRow, WeeklyTimeCardSignatures } from "@/types/reports";
import { toYmdDash } from "@/lib/reports/dates";
import BootstrapSelect, { type SelectOption } from "./legacy/BootstrapSelect";
import BootstrapDatepicker from "./legacy/BootstrapDatepicker";
import { useAjax, useSweetAlert } from "./legacy/LegacyRuntime";
import { DT_TABLE_CLASS, dtRowClass, useRowsAfterTbody } from "./legacy/dataTable";

// Copied as-is from the original page.
const PAGE_STYLE = `
    .landscape-page {
        page: orientation-landscape;
    }

    .portrait-page {
        page: orientation-portrait;
    }
    .width-95{
        width:145px !important;
    }

    @page orientation-portrait {
    size: A4 portrait;
}

    @page orientation-landscape {
        size: A4 landscape;
    }


    @media screen {
        #printSection {
            display: none;
        }
    }

    @media print {
        body * {
            visibility: hidden;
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

        #tableMain, #reasonTable, #verifyTable {
            border: 0px;
            border-collapse: collapse;
            border-spacing: 0px;
            padding: 5px;
            margin: 0;
        }

        #tableMain td, #tableMain th, #reasonTable td, #reasonTable th, #verifyTable td, #verifyTable th {
            padding: 5px;
            margin: 0;
        }
    }
`;

const RIGHT_ALIGNED: (keyof WeeklyTimeCardRow)[] = [
  "inTime",
  "outTime",
  "duration",
  "normalHPay",
  "normalOT",
  "sundayHPay",
  "sundayOT",
  "holidayHPay",
  "holidayOT",
  "declaredHPay",
  "declaredOT",
];
const PLAIN_AFTER: (keyof WeeklyTimeCardRow)[] = ["A", "B", "C", "D", "E", "Remarks"];

type SignatureKey = keyof WeeklyTimeCardSignatures;
const EMPTY_SIGNATURES: Record<SignatureKey, string | null> = { LC: null, ES: null, EE: null, AC: null };

function SignatureCell({ id, src }: { id: string; src: string | null }) {
  return (
    <td className="text-left" style={{ border: "hidden" }} id={id}>
      {src !== null && (
        // The original always adds an 80x60 image, even with an empty source.
        // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
        <img width={80} height={60} style={{ width: 80, height: 60 }} src={src || undefined} />
      )}
    </td>
  );
}

const html = (value: string | null | undefined) => ({ __html: value ?? "" });

export default function WeeklyTimeCardReport() {
  const api = getReportsApi();
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();

  const [users, setUsers] = useState<SelectOption[]>([]);
  const [employee, setEmployee] = useState<string | null>(null);
  const [startDate, setStartDate] = useState("");
  const [rows, setRows] = useState<WeeklyTimeCardRow[] | null>(null);
  const [lastRowHtml, setLastRowHtml] = useState<string | null>(null);
  const [userHtml, setUserHtml] = useState("");
  const [signatures, setSignatures] = useState(EMPTY_SIGNATURES);
  const [today, setToday] = useState("");
  const tableRef = useRef<HTMLTableElement>(null);
  const loadingUsers = useRef(false);

  useRowsAfterTbody(tableRef, lastRowHtml);

  useEffect(() => {
    // The original renders this date on the server.
    const t = setTimeout(() => setToday(toYmdDash(new Date())), 0);
    return () => clearTimeout(t);
  }, []);

  const loadUsers = async () => {
    if (users.length > 0 || loadingUsers.current) return;
    loadingUsers.current = true;
    try {
      const result = await ajax(api.usersRequested());
      if (result.isSuccess) {
        const options = result.dataBundle.map((u) => ({ value: u.USERNAME, text: `${u.USERNAME}-${u.CALLING_NAME}`, subtext: u.DESIGNATION }));
        setUsers(options);
        // Same as the native select: the first option gets selected.
        if (options.length > 0) setEmployee((cur) => cur ?? options[0].value);
      } else {
        await sweetAlert({ title: "Error !", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
      }
    } catch (e) {
      window.alert(String(e));
    } finally {
      loadingUsers.current = false;
    }
  };

  const view = async () => {
    if (employee === null) {
      await sweetAlert({ title: "Error", text: "Please select an Employee", type: "error" });
      return;
    }
    if (startDate === "") {
      await sweetAlert({ title: "Error", text: "Please select a Date", type: "error" });
      return;
    }
    try {
      const result = await ajax(api.weeklyDataRequested({ employeeNumber: employee, StartDate: startDate }));
      if (result.isSuccess) {
        const data = result.dataBundle;
        setRows(data.tableData);
        setLastRowHtml(data.lastRowHtml);
        setUserHtml(data.userHtml);
        // "AA" means no signature.
        setSignatures((prev) => {
          const next = { ...prev };
          (Object.keys(EMPTY_SIGNATURES) as SignatureKey[]).forEach((k) => {
            if (data.signatureData[k] !== "AA") next[k] = data.signatureData[k];
          });
          return next;
        });
      } else {
        await sweetAlert({ title: "Error", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
      }
    } catch (e) {
      window.alert(String(e));
    }
  };

  const initialised = rows !== null;
  const th = (extra = "") => `text-center${extra}${initialised ? " sorting_disabled" : ""}`;

  const table = (
    <table
      ref={tableRef}
      id="tableMain"
      className={`table table-bordered zero-padding-table table-responsive w-100${initialised ? ` ${DT_TABLE_CLASS}` : ""}`}
      role={initialised ? "grid" : undefined}
    >
      <thead>
        <tr role={initialised ? "row" : undefined}>
          <th className={th()} rowSpan={2}>DATE</th>
          <th className={th(" width-95")} rowSpan={2}>JOB NO &amp; CATEGORY</th>
          <th className="text-center" colSpan={2}>WORKING TIME</th>
          <th className={th()} rowSpan={2}>ACTUAL WORKING HOURS</th>
          <th className="text-center" colSpan={2}>NORMAL</th>
          <th className="text-center" colSpan={2}>SUNDAY</th>
          <th className="text-center" colSpan={2}>HOLIDAY</th>
          <th className="text-center" colSpan={2}>DECLARED HOLIDAY</th>
          <th className="text-center" colSpan={5}>UNALLOCATED TIME</th>
          <th className={th()} rowSpan={2}>REMARKS</th>
        </tr>
        <tr role={initialised ? "row" : undefined}>
          <th className={th()}>IN TIME</th>
          <th className={th()}>OUT TIME</th>
          <th className={th()}>H / PAY</th>
          <th className={th()}>OT</th>
          <th className={th()}>H / PAY</th>
          <th className={th()}>OT</th>
          <th className={th()}>H / PAY</th>
          <th className={th()}>OT</th>
          <th className={th()}>H / PAY</th>
          <th className={th()}>OT</th>
          <th className={th()}>A</th>
          <th className={th()}>B</th>
          <th className={th()}>C</th>
          <th className={th()}>D</th>
          <th className={th()}>E</th>
        </tr>
      </thead>
      <tbody>
        {rows?.length === 0 && (
          <tr className="odd">
            <td valign="top" colSpan={19} className="dataTables_empty">
              No data available in table
            </td>
          </tr>
        )}
        {rows?.map((r, i) => (
          <tr key={`${r.date}-${i}`} role="row" className={[dtRowClass(i), r.backgroundCss || ""].join(" ").trim()}>
            <td dangerouslySetInnerHTML={html(r.date)} />
            <td dangerouslySetInnerHTML={html(r.job)} />
            {RIGHT_ALIGNED.map((k) => (
              <td key={k} className="text-right" dangerouslySetInnerHTML={html(r[k] as string)} />
            ))}
            {PLAIN_AFTER.map((k) => (
              <td key={k} dangerouslySetInnerHTML={html(r[k] as string)} />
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
          <div className="col-md-12  card-sec">
            <div className="row mar-dash">
              <div className="col-md-12 pad-dash">
                <div className="row">
                  <div className="col-md-12 dash-inner main-nav-border">
                    <div className="row">
                      <div className="col-md-12">
                        <h5>WEEKLY TIMECARD</h5>
                      </div>
                    </div>
                    <hr className="mar-hr" />
                    <div className="row mar-bottom-4">
                      <div className="col-md-3 pad-dash">
                        <BootstrapSelect id="optionUsers" options={users} value={employee} onChange={setEmployee} onShow={loadUsers} />
                      </div>
                      <div className="col-md-2 pad-dash">
                        <BootstrapDatepicker
                          type="text"
                          readOnly
                          className="form-control datepicker"
                          id="inputStartDate"
                          placeholder="Start"
                          value={startDate}
                          onChange={setStartDate}
                          beforeShowDay={(d) => d.getDate() === 1 || d.getDate() === 16}
                        />
                      </div>
                      <div className="col-md-2 pad-dash">
                        <button type="button" id="buttonViewData" className="btn btn-outline-info w-100" onClick={view}>
                          View
                        </button>
                      </div>
                      <div className="col-md-2 pad-dash offset-3">
                        <button type="button" id="buttonPrint" className="btn btn-outline-success w-100" onClick={() => window.print()}>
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
        <div id="print">
          <div className="row">
            <div className="col-md-12  card-sec-report">
              <div className="row mar-dash">
                <div className="col-md-12 pad-dash">
                  <div className="row">
                    <div className="col-md-12 dash-inner main-nav-border landscape-page">
                      <div className="row mar-bottom-4">
                        <div className="col-md-11 pad-dash centered">
                          <div className="row">
                            <div className="col">
                              <h5>Ceylon Electricity Board</h5>
                            </div>
                          </div>
                          <div className="row">
                            <div className="col">
                              <h5>
                                <u>Weekly Time Card</u>
                              </h5>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div id="divUser" dangerouslySetInnerHTML={html(userHtml)} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="row">
            <div className="col-md-12  card-sec-report">
              <div className="row mar-dash">
                <div className="col-md-12 pad-dash">
                  <div className="row">
                    <div className="col-md-12 dash-inner main-nav-border landscape-page">
                      {initialised ? (
                        <div id="tableMain_wrapper" className="dataTables_wrapper no-footer">
                          {table}
                        </div>
                      ) : (
                        table
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="row">
            <div className="col-md-12  card-sec-report">
              <div className="row mar-dash">
                <div className="col-md-4 pad-dash">
                  <div className="col-md-12 pad-dash">
                    <div className="row">
                      <div className="col-md-12 dash-inner main-nav-border landscape-page">
                        <table className="table table-bordered privilege-table-main" style={{ width: "100%" }} id="reasonTable">
                          <tbody>
                            <tr>
                              <td className="text-center" colSpan={2}>Unallocated TIME</td>
                            </tr>
                            {[
                              ["A", "Lack Of Materials"],
                              ["B", "Lack Of Transport"],
                              ["C", "Lack Of Tools"],
                              ["D", "Inclement Weather"],
                              ["E", "Miscellaneous"],
                            ].map(([k, label]) => (
                              <tr key={k}>
                                <td className="text-center">{k}</td>
                                <td className="text-center">{label}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="col-md-8 pad-dash">
                  <div className="col-md-12 pad-dash">
                    <div className="row">
                      <div className="col-md-12 dash-inner main-nav-border landscape-page">
                        <table className="table table-bordered privilege-table-main" style={{ width: "100%", border: "hidden" }} id="verifyTable">
                          <tbody>
                            <tr style={{ border: "hidden" }}>
                              <td className="text-left" style={{ border: "hidden" }}>Sign E.S</td>
                              <SignatureCell id="esSignatureInput" src={signatures.ES} />
                            </tr>
                            <tr style={{ border: "hidden" }}>
                              <td className="text-center" style={{ border: "hidden" }} colSpan={2}>
                                I Certify that the above Normal &amp; O.T Hours are Correct{" "}
                              </td>
                            </tr>
                            <tr style={{ border: "hidden" }}>
                              <td className="text-left" style={{ border: "hidden" }}> Leave Clerk</td>
                              <SignatureCell id="lcSignatureInput" src={signatures.LC} />
                            </tr>
                            <tr style={{ border: "hidden" }}>
                              <td className="text-left" style={{ border: "hidden" }}>Admin Clerk</td>
                              <SignatureCell id="acSignatureInput" src={signatures.AC} />
                            </tr>
                            <tr style={{ border: "hidden" }}>
                              <td className="text-left" style={{ border: "hidden" }}>Electrical Engineer</td>
                              <SignatureCell id="eeSignatureInput" src={signatures.EE} />
                            </tr>
                            <tr style={{ border: "hidden" }}>
                              <td className="text-left" style={{ border: "hidden" }}>Date</td>
                              <td className="text-left">{today}</td>
                            </tr>
                          </tbody>
                        </table>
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
  );
}
