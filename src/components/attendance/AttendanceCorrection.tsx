"use client";

// Attendance/employeeattendancecorrection: the user's requests to correct a swipe time, and the
// dialog that builds a list of corrections to send.
import { useRef, useState } from "react";
import BootstrapDatepicker from "@/components/legacy/BootstrapDatepicker";
import BootstrapModal from "@/components/legacy/BootstrapModal";
import BootstrapSelect, { type SelectOption } from "@/components/legacy/BootstrapSelect";
import BootstrapTimepicker from "@/components/legacy/BootstrapTimepicker";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import { sanitizeHtml } from "@/lib/sanitize-html";
import { amsPost } from "@/services/ams/client";
import type { MovementUser } from "./PreMovements";
import SelfRequestList from "./SelfRequestList";
import { swipeDateTime } from "./swipeDateTime";

interface Correction {
  id: number;
  date: string;
  type: string;
  time: string;
  reason: string;
  /** The swipe AMS has for that day, "" when there is none. */
  actualTime: string;
}

const IN_OUT: SelectOption[] = [
  { value: "IN", text: "IN" },
  { value: "OUT", text: "OUT" },
];

export default function AttendanceCorrection({ user }: { user: MovementUser }) {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [inOut, setInOut] = useState("IN");
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  // correctedAttList, and the rows on screen (null until the first Add writes the table). REMOVE
  // drops one row but every entry with its id, and ids can repeat after a removal.
  const [list, setList] = useState<Correction[]>([]);
  const [shown, setShown] = useState<Correction[] | null>(null);
  const tableRef = useRef<HTMLTableElement>(null);

  async function add() {
    if (date.length === 0) {
      await sweetAlert({ title: "Required", text: "Please Select A Date", type: "warning" });
      return;
    }
    if (time.length === 0) {
      await sweetAlert({ title: "Required", text: "Please Select Correct Time", type: "warning" });
      return;
    }
    const result = await ajax(
      amsPost<string | null>("Attendance/GetActualSwipedTime", { date, inOutStatus: inOut === "IN" ? "1" : "0" }),
    );
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error", text: "Error In Checking Whether Saving Is Allowed..!!", type: "error" });
      return;
    }
    const actualTime = String(result.dataBundle);
    const next = list.map((r) => ({ ...r }));
    const existing = next.find((r) => r.date === date && r.type === inOut);
    if (existing) Object.assign(existing, { time, reason, actualTime });
    else next.push({ id: next.length + 1, date, type: inOut, time, reason, actualTime });
    setList(next);
    setShown(next);
  }

  function remove(index: number) {
    const id = shown?.[index].id;
    setList((rows) => rows.filter((r) => r.id !== id));
    setShown((rows) => rows && rows.filter((_, i) => i !== index));
  }

  async function submit() {
    // Read before the dialog closes, while the cells have their rendered text.
    const rows = Array.from(tableRef.current?.tBodies[0].rows ?? [], (tr) => Array.from(tr.cells, (td) => td.innerText));
    setOpen(false);
    if (list.length === 0) {
      await sweetAlert({ title: "Denied", text: "No Data To Be Saved..!!", type: "warning" });
      return;
    }
    const corrections = rows.map((cells) => ({
      IN_OUT_STATUS_ID: cells[2] === "IN" ? "1" : "0",
      CORRECTED_DTM: swipeDateTime(cells[1], cells[3]),
      ACTUAL_DTM: cells[4] !== "" ? swipeDateTime(cells[1], cells[4]) : null,
      REASON: cells[5],
      EMPLOYEE_NUMBER: user.serviceNo,
    }));
    const data = new FormData();
    data.append("AttendaceCorrectionDataList", JSON.stringify(corrections));
    const result = await ajax(amsPost("Attendance/SaveAttendanceCorrectionData", data));
    if (result.isSuccess) {
      await sweetAlert({ title: "Success!", text: "Request Was Successfully Created..!!", type: "success" });
      window.location.reload();
    } else {
      await sweetAlert({ title: "Error..!!", text: `${result.errorMessage}`, type: "error" });
    }
  }

  const dialog = (
    <BootstrapModal id="modalAddElement" labelledBy="modalRequestDetailsLabel" open={open} onClose={() => setOpen(false)}>
      <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content min-height-70 min-width-70">
          <div className="modal-header modal-header-success">
            <h5 className="modal-title">Attendace Correction</h5>
            <button type="button" className="close" data-dismiss="modal" aria-label="Close">
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <div className="modal-body min-height-70">
            <div className="row">
              <div className="col-md-12 pad-main">
                <div className="row">
                  <div className="col-md-12 card-sec">
                    <div className="row mar-form-data">
                      <div className="col-md-6 pad-form-data" hidden>
                        <div className="form-group">
                          <input id="serviceNo" name="serviceNo" type="text" className="form-control input-md" defaultValue={user.serviceNo} hidden />
                          <input id="Name" name="Name" type="text" className="form-control input-md" defaultValue={user.name} hidden />
                          <input id="ImmUserName" name="ImmUserName" type="text" className="form-control input-md" defaultValue={user.immUserName} hidden />
                          <input id="designation" name="designation" type="text" className="form-control input-md" defaultValue={user.designation} hidden />
                        </div>
                      </div>
                    </div>
                    <div className="row mar-form-data">
                      <div className="col-md-4 pad-dash">
                        <BootstrapDatepicker
                          type="text"
                          readOnly
                          className="form-control datepicker"
                          id="date"
                          placeholder="Date"
                          format="yyyy/mm/dd"
                          value={date}
                          onChange={setDate}
                        />
                      </div>
                      <div className="col-md-2 pad-dash">
                        <BootstrapSelect
                          id="optionInOut"
                          options={IN_OUT}
                          value={inOut}
                          onChange={setInOut}
                          title="Nothing Selected"
                          selectClassName="form-control selectpicker show-tick"
                        />
                      </div>
                      <div className="col-md-2 pad-dash">
                        <BootstrapTimepicker
                          type="text"
                          readOnly
                          className="form-control timepicker"
                          id="time"
                          placeholder="Start"
                          value={time}
                          onChange={setTime}
                        />
                      </div>
                      <div className="col-md-4 pad-dash">
                        <input
                          type="text"
                          id="reason"
                          name="reason"
                          className="form-control input-md"
                          placeholder="Reason"
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="row mar-form-data">
                      <div className="col-md-2 pad-dash offset-10">
                        <button type="button" id="addToTable" className="btn btn-outline-info w-100" onClick={add}>
                          Add
                        </button>
                      </div>
                    </div>
                  </div>
                  <br />
                  <br />
                  <div className="col-md-12 card-sec">
                    <div className="col-md-12 table-responsive" id="tableDiv">
                      {shown && (
                        // The original also has table-striped here, but writes its rows outside a
                        // tbody, where the stripes don't apply.
                        <table className="table table-bordered fullWidth" id="tableSub" ref={tableRef}>
                          <thead>
                            <tr>
                              <th className="d-none">Id</th>
                              <th scope="col">Date</th>
                              <th scope="col">Correction Type</th>
                              <th scope="col">Time</th>
                              <th scope="col">Actual Time</th>
                              <th scope="col">Reason</th>
                              <th scope="col">Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {shown.map((row, i) => (
                              <tr key={i}>
                                <td className="d-none">{row.id}</td>
                                <td> {row.date} </td>
                                <td>{row.type}</td>
                                <td>{row.time}</td>
                                <td>{row.actualTime}</td>
                                <td dangerouslySetInnerHTML={{ __html: sanitizeHtml(row.reason) }} />
                                <td>
                                  <button type="button" className="btn btn-danger" onClick={() => remove(i)}>
                                    REMOVE
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button id="submit" className="btn btn-outline-success" data-dismiss="modal" onClick={submit}>
              Submit
            </button>
            <button className="btn btn-outline-danger" data-dismiss="modal">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </BootstrapModal>
  );

  return (
    <SelfRequestList
      heading="ATTENDANCE CORRECTION"
      requestTypeId="2"
      onCreateNew={() => setOpen(true)}
      addDialog={dialog}
    />
  );
}
