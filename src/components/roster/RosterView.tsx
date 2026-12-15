"use client";

// Roster/employeerosterview: a roster (or roster edit) request opened from Pending Tasks, where
// the approver views the month's roster and sets the next status.
import { useState } from "react";
import BootstrapSelect, { type SelectOption } from "@/components/legacy/BootstrapSelect";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import MonthPicker from "@/components/legacy/MonthPicker";
import ServerHtml from "@/components/legacy/ServerHtml";
import { monthRange } from "@/components/attendance/timeCardShared";
import { parseOptions } from "@/lib/parseOptions";
import { amsErrorText, amsPost } from "@/services/ams/client";

/** The values AMS writes into the original page's inputs. */
export interface RosterRequest {
  fromDate: string;
  basicDataId: string;
  requestTypeId: string;
  statusDataId: string;
  statusId: string;
  nextStatusId: string;
  editRoster: string;
  locationId: string;
  user: string;
}

const LEGEND = [
  "N/A - Not Allowed",
  "D - Day",
  "N - Night",
  "N SB - Night StandBy",
  "D/N - Day/Night",
  "D/N SB - Day/Night StandBy",
];

function RosterLegend() {
  return (
    <div className="row">
      <div className="col-md-12 pad-main">
        <div className="row">
          <div className="col-md-12 card-sec">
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

/** CreateRosterDic: the duties shown in the table, by employee number and date. */
function rosterDictionary() {
  const table = document.getElementById("tableRosterDetails") as HTMLTableElement | null;
  if (!table) return null;
  const roster: Record<string, Record<string, string>> = {};
  for (let i = 2; i < table.rows.length; i++) {
    const cells = table.rows[i].cells;
    if (cells.length <= 2) continue;
    const duties: Record<string, string> = {};
    for (let j = 3; j < cells.length; j++) {
      const duty = cells[j].innerText;
      if (duty !== "" && duty !== "-") duties[table.rows[1].cells[j - 3].innerText] = duty;
    }
    roster[cells[0].innerText] = duties;
  }
  return roster;
}

export default function RosterView({ request }: { request: RosterRequest }) {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();

  // $(document).ready: the month of the request's first day; the picker stays disabled.
  const [month] = useState(() => {
    const d = new Date(request.fromDate);
    return `${`0${d.getMonth() + 1}`.slice(-2)}/${d.getFullYear()}`;
  });
  const [statuses, setStatuses] = useState<SelectOption[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [rosterHtml, setRosterHtml] = useState("");

  async function viewData() {
    const result = await ajax(
      amsPost<{ tableData: string }>("Roster/EmployeeRosterDataRequested", {
        employeeNumber: request.user,
        ...monthRange(month),
        basicDataId: request.basicDataId,
        editRoster: request.editRoster,
      }),
    );
    if (result.isSuccess) setRosterHtml(result.dataBundle.tableData);
    else await sweetAlert({ title: "Error", text: amsErrorText(result), type: "error" });
  }

  async function loadUpdateStatus() {
    const result = await ajax(
      amsPost<string>("Process/LoadUpdateStatus", {
        requestTypeId: request.requestTypeId,
        basicDataId: request.basicDataId,
        statusId: request.statusId,
        statusDataId: request.statusDataId,
      }),
    );
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error !", text: amsErrorText(result), type: "error" });
      return;
    }
    const options = parseOptions(result.dataBundle);
    setStatuses(options);
    // A select without a title shows its first option once options are added.
    setStatus(options[0]?.value ?? null);
  }

  async function updateData() {
    if (status === null) {
      await sweetAlert({ title: "Required !", text: "Please Select the update Status", type: "error" });
      return;
    }
    // The original's script stops here when the roster has not been viewed: nothing is sent.
    const rosterDataDic = rosterDictionary();
    if (!rosterDataDic) return;
    const result = await ajax(
      amsPost("Roster/EmployeeRosterDataApproved", {
        statusDataID: request.statusDataId,
        nextStatusId: status,
        basicDataId: request.basicDataId,
        rosterDataDic,
        editRoster: request.editRoster,
        locationId: request.locationId,
        ...monthRange(month),
      }),
    );
    if (result.isSuccess) {
      await sweetAlert({ title: "Success !", text: "The request has been processed successfully", type: "success" });
      window.close();
    } else {
      await sweetAlert({ title: "Error !", text: `${result.errorShow} , ${result.errorMessage}`, type: "error" });
      window.location.reload();
    }
  }

  return (
    <>
      <input type="text" id="fromDate" defaultValue={request.fromDate} hidden />
      <input type="text" id="basicDataId" defaultValue={request.basicDataId} hidden />
      <input type="hidden" id="requestTypeId" defaultValue={request.requestTypeId} hidden />
      <input type="hidden" id="statusDataId" defaultValue={request.statusDataId} hidden />
      <input type="hidden" id="statusId" defaultValue={request.statusId} hidden />
      <input type="hidden" id="nextStatusId" defaultValue={request.nextStatusId} hidden />
      <input type="hidden" id="editRoster" defaultValue={request.editRoster} hidden />
      <input type="hidden" id="locationId" defaultValue={request.locationId} hidden />
      <div className="row">
        <div className="col-md-12 pad-main">
          <div className="row">
            <div className="col-md-12 card-sec">
              <div className="row mar-dash">
                <div className="col-md-12 pad-dash">
                  <div className="row">
                    <div className="col-md-12 dash-inner main-nav-border">
                      <div className="row">
                        <div className="col-md-3 pad-dash">
                          <input type="text" readOnly className="form-control" id="optionUsers" defaultValue={request.user} />
                        </div>
                        <div className="col-md-2 pad-dash">
                          <MonthPicker
                            type="text"
                            readOnly
                            className="form-control month-year-input"
                            id="inputMonth"
                            placeholder="Month"
                            disabled
                            style={{ opacity: 0.5 }}
                            value={month}
                            onChange={() => undefined}
                          />
                        </div>
                        <div className="col-md-2 pad-dash">
                          <button type="button" id="buttonViewData" className="btn btn-outline-success w-100" onClick={viewData}>
                            View Data
                          </button>
                        </div>
                        <div className="col-md-2 pad-dash offset-1">
                          <BootstrapSelect
                            id="optionUpdateStatus"
                            options={statuses}
                            value={status}
                            onChange={setStatus}
                            onShow={() => {
                              if (statuses.length === 0) loadUpdateStatus();
                            }}
                          />
                        </div>
                        <div className="col-md-2 pad-dash">
                          <button type="button" id="buttonUpdateData" className="btn btn-outline-warning w-100" onClick={updateData}>
                            Update
                          </button>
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
      <div className="row">
        <div className="col-md-12 pad-main">
          <RosterLegend />
          <div className="row">
            <div className="col-md-12 pad-dash">
              <div className="row mar-dash">
                <ServerHtml className="col-md-12 card-sec" id="rosterData" html={rosterHtml} />
              </div>
            </div>
          </div>
          <RosterLegend />
        </div>
      </div>
    </>
  );
}
