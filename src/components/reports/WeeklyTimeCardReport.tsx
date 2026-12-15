"use client";

// Replica of /AMSCEB/Report/weeklytimecardreport.
// Employees load the first time the dropdown opens, and "Start" only allows the 1st or 16th.
import { amsErrorText } from "@/services/ams/client";
import { useEffect, useRef, useState } from "react";
import { getReportsApi } from "@/services/reports/reportsApi";
import type { WeeklyTimeCardRow, WeeklyTimeCardSignatures } from "@/types/reports";
import { toYmdDash } from "@/lib/dates";
import BootstrapSelect, { type SelectOption } from "@/components/legacy/BootstrapSelect";
import BootstrapDatepicker from "@/components/legacy/BootstrapDatepicker";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import ServerHtml from "@/components/legacy/ServerHtml";
import ReportTable, { type ReportColumn, type ReportHeaderCell, type ReportTableData } from "./ReportTable";

// From the original page, plus the min-content width: the original prints a copy of #print placed
// inside #print, which leaves the copy as narrow as its content allows.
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
            width: min-content;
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

const HEADER: ReportHeaderCell[][] = [
  [
    { text: "DATE", rowSpan: 2 },
    { text: "JOB NO & CATEGORY", rowSpan: 2, className: "width-95" },
    { text: "WORKING TIME", colSpan: 2 },
    { text: "ACTUAL WORKING HOURS", rowSpan: 2 },
    { text: "NORMAL", colSpan: 2 },
    { text: "SUNDAY", colSpan: 2 },
    { text: "HOLIDAY", colSpan: 2 },
    { text: "DECLARED HOLIDAY", colSpan: 2 },
    { text: "UNALLOCATED TIME", colSpan: 5 },
    { text: "REMARKS", rowSpan: 2 },
  ],
  [
    { text: "IN TIME" },
    { text: "OUT TIME" },
    { text: "H / PAY" },
    { text: "OT" },
    { text: "H / PAY" },
    { text: "OT" },
    { text: "H / PAY" },
    { text: "OT" },
    { text: "H / PAY" },
    { text: "OT" },
    { text: "A" },
    { text: "B" },
    { text: "C" },
    { text: "D" },
    { text: "E" },
  ],
];

const COLUMNS: ReportColumn<WeeklyTimeCardRow>[] = [
  { data: "date" },
  { data: "job" },
  { data: "inTime", className: "text-right" },
  { data: "outTime", className: "text-right" },
  { data: "duration", className: "text-right" },
  { data: "normalHPay", className: "text-right" },
  { data: "normalOT", className: "text-right" },
  { data: "sundayHPay", className: "text-right" },
  { data: "sundayOT", className: "text-right" },
  { data: "holidayHPay", className: "text-right" },
  { data: "holidayOT", className: "text-right" },
  { data: "declaredHPay", className: "text-right" },
  { data: "declaredOT", className: "text-right" },
  { data: "A" },
  { data: "B" },
  { data: "C" },
  { data: "D" },
  { data: "E" },
  { data: "Remarks" },
];

type SignatureKey = keyof WeeklyTimeCardSignatures;
const EMPTY_SIGNATURES: Record<SignatureKey, string | null> = { LC: null, ES: null, EE: null, AC: null };

const SIGNATURE_SIZE = { width: 80, height: 60, aspectRatio: "auto 80 / 60" };

function SignatureCell({ id, src }: { id: string; src: string | null }) {
  return (
    <td className="text-left" style={{ border: "hidden" }} id={id}>
      {src !== null && (
        // The original adds an 80x60 image even without a signature. React drops an empty src, and
        // without one the space disappears when printing, so it's set on the element. The size is
        // a style because the .ams-legacy reset cancels width and height attributes.
        // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
        <img key={src} style={SIGNATURE_SIZE} ref={(img) => img?.setAttribute("src", src)} />
      )}
    </td>
  );
}

export default function WeeklyTimeCardReport() {
  const api = getReportsApi();
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();

  const [users, setUsers] = useState<SelectOption[]>([]);
  const [employee, setEmployee] = useState<string | null>(null);
  const [startDate, setStartDate] = useState("");
  const [table, setTable] = useState<ReportTableData<WeeklyTimeCardRow> | null>(null);
  const [userHtml, setUserHtml] = useState("");
  const [signatures, setSignatures] = useState(EMPTY_SIGNATURES);
  const [today, setToday] = useState("");
  const loadingUsers = useRef(false);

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
        await sweetAlert({ title: "Error !", text: amsErrorText(result), type: "error" });
      }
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
    const result = await ajax(api.weeklyDataRequested({ employeeNumber: employee, StartDate: startDate }));
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error", text: amsErrorText(result), type: "error" });
      return;
    }
    const data = result.dataBundle;
    setTable({ rows: data.tableData, sumHtml: data.lastRowHtml });
    setUserHtml(data.userHtml);
    // "AA" means no signature; the cell then keeps what it last showed.
    setSignatures((prev) => {
      const next = { ...prev };
      (Object.keys(EMPTY_SIGNATURES) as SignatureKey[]).forEach((k) => {
        if (data.signatureData[k] !== "AA") next[k] = data.signatureData[k];
      });
      return next;
    });
  };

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
                      <ServerHtml id="divUser" html={userHtml} />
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
                      <ReportTable
                        className="table table-bordered zero-padding-table table-responsive w-100"
                        header={HEADER}
                        columns={COLUMNS}
                        data={table}
                        rowClass={(row) => row.backgroundCss}
                      />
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
