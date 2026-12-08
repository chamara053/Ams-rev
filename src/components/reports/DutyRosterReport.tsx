"use client";

// Replica of /AMSCEB/Report/rosterdutyreport.
// View stays disabled until the location dropdown has been opened once (that selects the
// user's own location). Only designation "2" can change the location.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { getReportsApi } from "@/services/reports/reportsApi";
import type { ReportSessionUser } from "@/types/reports";
import { lastDayOfMonth, pad2, parseMonthYear, toYmdSlash } from "@/lib/reports/dates";
import BootstrapSelect, { type SelectOption } from "./legacy/BootstrapSelect";
import MonthPicker from "./legacy/MonthPicker";
import { useAjax, useSweetAlert } from "./legacy/LegacyRuntime";

// Copied as-is from the original page.
const PAGE_STYLE = `
    @page {
        size: A4 landscape;
        margin: 0;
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

        #tableRosterDetails {
            border: 0px;
            border-collapse: collapse;
            border-spacing: 0px;
            padding: 5px;
            margin: 0;
        }

            #tableRosterDetails td, #tableRosterDetails th {
                padding: 5px;
                margin: 0;
            }
    }
`;

const LEGEND = [
  "N/A   -   Not Allowed",
  "D   -   Day",
  "N   -   Night",
  "N SB    -  Night StandBy",
  "D/N     -   Day/Night",
  "D/N SB  -   Day/Night StandBy",
];

// Matches the original DisableEnableElements().
const disabledStyle = (disabled: boolean) => ({ opacity: disabled ? "0.5" : "1" });

function LegendCard() {
  return (
    <div className="row">
      <div className="col-md-12 pad-main">
        <div className="row">
          <div className="col-md-12  card-sec">
            <div className="row mar-dash">
              <div className="col-md-12 pad-dash">
                <div className="row">
                  <div className="col-md-12 dash-inner main-nav-border">
                    <div className="row">
                      {LEGEND.map((text) => (
                        <div key={text} className="col-md-2 pad-dash">
                          <div className="row">
                            <div className="col-md-12 border-black-1">{text}</div>
                          </div>
                        </div>
                      ))}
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

export default function DutyRosterReport() {
  const api = getReportsApi();
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();

  const [session, setSession] = useState<ReportSessionUser | null>(null);
  const [users, setUsers] = useState<SelectOption[]>([]);
  const [employee, setEmployee] = useState<string | null>(null);
  const [month, setMonth] = useState("");
  const [locations, setLocations] = useState<SelectOption[]>([]);
  const [location, setLocation] = useState<string | null>(null);
  const [locationLocked, setLocationLocked] = useState(false);
  const [viewDisabled, setViewDisabled] = useState(true);
  const [printDisabled, setPrintDisabled] = useState(true);
  const [reportName, setReportName] = useState<ReactNode>(<u>Roster Duty</u>);
  const [rosterHtml, setRosterHtml] = useState("");
  const loadingLocations = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const d = new Date();
    const t = setTimeout(() => setMonth(`${pad2(d.getMonth() + 1)}/${d.getFullYear()}`), 0);
    api.getSessionUser().then((s) => !cancelled && setSession(s));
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

  const loadLocations = async () => {
    if (locations.length > 0 || loadingLocations.current) return;
    loadingLocations.current = true;
    try {
      const result = await ajax(api.loadLocations());
      if (result.isSuccess) {
        const options = result.dataBundle.map((l) => ({ value: l.LOCATION_ID, text: l.LOCATION }));
        setLocations(options);
        const own = session ?? (await api.getSessionUser());
        // On the original, selecting the user's location fires "change", which enables View.
        if (options.some((o) => o.value === own.locationId)) {
          setLocation(own.locationId);
          setViewDisabled(false);
        }
        if (own.designationId !== "2") setLocationLocked(true);
      } else {
        await sweetAlert({ title: "Error !", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
      }
    } catch (e) {
      window.alert(String(e));
    } finally {
      loadingLocations.current = false;
    }
  };

  const changeLocation = (value: string) => {
    setLocation(value);
    setViewDisabled(false);
  };

  const view = async () => {
    const date = parseMonthYear(month);
    if (date) {
      const sDate = toYmdSlash(new Date(date.getFullYear(), date.getMonth(), 1));
      const eDate = toYmdSlash(lastDayOfMonth(date.getFullYear(), date.getMonth()));
      setReportName(`${date.getFullYear()}- Duty Roster - ${date.toLocaleString("default", { month: "long" })}`);
      // The original enables Print without waiting for the response.
      setPrintDisabled(false);
      try {
        const result = await ajax(
          api.rosterDataRequested({ employeeNumber: employee ?? "", startDate: sDate, endDate: eDate, location: location ?? "" }),
        );
        if (result.isSuccess) {
          setRosterHtml(result.dataBundle.tableData);
        } else {
          await sweetAlert({ title: "Error", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
        }
      } catch (e) {
        window.alert(String(e));
      }
    }
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: PAGE_STYLE }} />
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
                          <h5>DUTY ROSTER</h5>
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
                        <div className="col-md-3 pad-dash">
                          <BootstrapSelect
                            id="optionLocations"
                            options={locations}
                            value={location}
                            onChange={changeLocation}
                            onShow={loadLocations}
                            nativeDisabled={locationLocked}
                          />
                        </div>

                        <div className="col-md-2 pad-dash">
                          <button
                            type="button"
                            id="buttonViewData"
                            className="btn btn-outline-info w-100"
                            disabled={viewDisabled}
                            style={disabledStyle(viewDisabled)}
                            onClick={view}
                          >
                            View
                          </button>
                        </div>
                        <div className="col-md-2 pad-dash">
                          <button
                            type="button"
                            id="buttonPrintData"
                            className="btn btn-outline-success w-100"
                            disabled={printDisabled}
                            style={disabledStyle(printDisabled)}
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

        <input id="locationId" name="locationId" type="text" className="form-control input-md" value={session?.locationId ?? ""} readOnly hidden />
        <input id="designationId" name="designationId" type="text" className="form-control input-md" value={session?.designationId ?? ""} readOnly hidden />
      </div>
      <div id="print">
        <div className="row">
          <div className="col-md-12 card-sec-report">
            <div className="row mar-dash">
              <div className="col-md-12 pad-dash">
                <div className="row">
                  <div className="col-md-12 dash-inner main-nav-border">
                    <div className="row mar-bottom-4">
                      <div className="col-md-11 pad-dash centered">
                        <div className="row">
                          <div className="col">
                            <h5>Ceylon Electricity Board</h5>
                          </div>
                        </div>

                        <div className="row">
                          <div className="col">
                            <h5 id="reportName">{reportName}</h5>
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
        <LegendCard />
        <div className="row">
          <div className="col-md-12 pad-main">
            <div className="row">
              <div className="col-md-12 pad-dash">
                <div className="row mar-dash">
                  <div className="col-md-12  card-sec-report" id="rosterData" dangerouslySetInnerHTML={{ __html: rosterHtml }} />
                </div>
              </div>
            </div>
          </div>
        </div>
        <LegendCard />
      </div>
    </>
  );
}
