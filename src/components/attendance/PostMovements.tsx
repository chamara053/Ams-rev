"use client";

// Attendance/employeemovementsclosure and employeemovementsclosurebulk: the user's movement
// closures, the "Movement Closure" dialog that lists approved pre movements, and "Edit Movement
// Closure" for one of them, for the user or (bulk) for the employees it was requested for.
import { useEffect, useRef, useState } from "react";
import BootstrapDatepicker from "@/components/legacy/BootstrapDatepicker";
import BootstrapModal from "@/components/legacy/BootstrapModal";
import BootstrapMultiSelect from "@/components/legacy/BootstrapMultiSelect";
import BootstrapTimepicker from "@/components/legacy/BootstrapTimepicker";
import LegacyDataTable, { type LegacyColumn } from "@/components/legacy/LegacyDataTable";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import { pad2, toYmdSlash } from "@/lib/dates";
import { amsPost } from "@/services/ams/client";
import SelfRequestList from "./SelfRequestList";

interface ApprovedMovement {
  PRE_MOVEMENT_ID?: string;
  PRE_MOVEMENT_BULK_ID?: string;
  MOVEMENT_TYPE: string;
  REFERENCE_NUMBER: string;
  DEPARTURE_DATE: string;
  RETURN_DATE: string;
  DESTINATION: string;
  REASON: string;
  EDIT: string;
}

interface Closer {
  PRE_MOVEMENT_ID?: string;
  PRE_MOVEMENT_BULK_ID?: string;
  DATE: string;
  IN_TIME: string;
  OUT_TIME: string;
}

interface Employee {
  USERNAME: string;
  CALLING_NAME: string;
}

const always = (className: string) => () => className;
/** The single page's rows carry PRE_MOVEMENT_ID, the bulk page's PRE_MOVEMENT_BULK_ID. */
const movementIdOf = (row: ApprovedMovement | Closer) =>
  String(row.PRE_MOVEMENT_BULK_ID ?? row.PRE_MOVEMENT_ID ?? "");

const MOVEMENT_COLUMNS: LegacyColumn<ApprovedMovement>[] = [
  { title: "MOVEMENT ID", thClassName: "d-none", data: movementIdOf, cellClass: always("d-none") },
  { title: "MOVEMENT TYPE", thClassName: "d-none", data: (r) => r.MOVEMENT_TYPE, cellClass: always("d-none") },
  { title: "MOVEMENT REFERENCE", scope: "col", data: (r) => r.REFERENCE_NUMBER },
  { title: "DEPARTURE DATE", scope: "col", data: (r) => r.DEPARTURE_DATE },
  { title: "RETURN DATE", scope: "col", data: (r) => r.RETURN_DATE },
  { title: "DESTINATION", scope: "col", data: (r) => r.DESTINATION },
  { title: "REASON", scope: "col", data: (r) => r.REASON },
  { title: "ACTION", scope: "col", data: (r) => r.EDIT },
];

/** What the time picker leaves in an input it is created on: the time as HH:mm. */
function pickerTime(text: string) {
  const match = /^\D*(\d{1,2})\D*(\d{1,2})?/.exec(text.trim());
  if (!match || Number(match[1]) > 23 || Number(match[2] ?? 0) > 59) return text;
  return `${pad2(Number(match[1]))}:${pad2(Number(match[2] ?? 0))}`;
}

/**
 * moment(date + time, 'YYYY-MM-DDLT').format('YYYY-MM-DD HH:mm:ss'): LT is "h:mm A", read
 * leniently, so a 24-hour time keeps its hour and a missing time is midnight.
 */
function closerDateTime(date: string, time: string) {
  const day = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(date);
  if (!day) return "Invalid date";
  const clock = /^\D*(\d{1,2})\D*(\d{1,2})?/.exec(time);
  const hours = clock ? Number(clock[1]) : 0;
  const minutes = clock?.[2] ? Number(clock[2]) : 0;
  if (hours > 23 || minutes > 59) return "Invalid date";
  return `${day[1]}-${pad2(Number(day[2]))}-${pad2(Number(day[3]))} ${pad2(hours)}:${pad2(minutes)}:00`;
}

interface CloserTimes {
  inTime: string;
  outTime: string;
}

interface Vehicle {
  vehicleNo: string;
  startingMileMeter: string;
  startTime: string;
  endingMileMeter: string;
  endTime: string;
  remark: string;
}

const NO_VEHICLE: Vehicle = {
  vehicleNo: "",
  startingMileMeter: "",
  startTime: "",
  endingMileMeter: "",
  endTime: "",
  remark: "",
};

type Dialog = "modalAddElement" | "modalAddElement123";

export default function PostMovements({ bulk }: { bulk: boolean }) {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();
  const [open, setOpen] = useState<Record<Dialog, boolean>>({ modalAddElement: false, modalAddElement123: false });
  const [departureDate, setDepartureDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [movements, setMovements] = useState<ApprovedMovement[] | null>(null);
  const [movementsKey, setMovementsKey] = useState(0);

  const [movementId, setMovementId] = useState<string | undefined>(undefined);
  const [closers, setClosers] = useState<Closer[] | null>(null);
  const [closersKey, setClosersKey] = useState(0);
  const [times, setTimes] = useState<CloserTimes[]>([]);
  // The page only ever appends to the Employees list, so each movement opened adds its employees
  // (again, if they are there already). Options are told apart by position.
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [vehicleShown, setVehicleShown] = useState(false);
  const [vehicle, setVehicle] = useState<Vehicle>(NO_VEHICLE);
  const [destination, setDestination] = useState("");
  const [reason, setReason] = useState("");
  const subTableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const d = new Date();
    /* eslint-disable react-hooks/set-state-in-effect -- today's date is only known in the browser */
    setDepartureDate(toYmdSlash(new Date(d.getFullYear(), d.getMonth(), 1)));
    setReturnDate(toYmdSlash(d));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const show = (dialog: Dialog, value: boolean) => setOpen((o) => ({ ...o, [dialog]: value }));
  const setVehicleField = (key: keyof Vehicle, value: string) => setVehicle((v) => ({ ...v, [key]: value }));
  const setTime = (index: number, key: keyof CloserTimes, value: string) =>
    setTimes((list) => list.map((t, i) => (i === index ? { ...t, [key]: value } : t)));

  // Submit in the first dialog lists the approved pre movements in the period.
  async function loadApprovedMovements() {
    const result = await ajax(
      amsPost<ApprovedMovement[] | null>(
        bulk ? "Attendance/RequestAllApprovedPreMovementBulkRequest" : "Attendance/RequestAllApprovedPreMovementRequest",
        { depatureDate: departureDate, returnDate },
      ),
    );
    if (!result.isSuccess) return;
    setMovements(result.dataBundle ?? []);
    setMovementsKey((k) => k + 1);
  }

  async function editMovement(row: ApprovedMovement) {
    setMovementId(movementIdOf(row));
    // The dialog opens at once; the dates fill in when AMS answers.
    if (row.MOVEMENT_TYPE === "Quick") setVehicleShown(true);
    setDestination(row.DESTINATION);
    setReason(row.REASON);
    show("modalAddElement123", true);
    const result = await ajax(
      amsPost<{ closerList: Closer[] | null; userList?: Employee[] | null }>(
        bulk ? "Attendance/GetSeperateClosersBulkForMovementRequest" : "Attendance/GetSeperateClosersForMovementRequest",
        { movementId: movementIdOf(row) },
      ),
    );
    if (!result.isSuccess) return;
    const list = result.dataBundle.closerList ?? [];
    setTimes(list.map((c) => ({ inTime: pickerTime(c.IN_TIME), outTime: pickerTime(c.OUT_TIME) })));
    setClosers(list);
    setClosersKey((k) => k + 1);
    if (bulk) addEmployees(result.dataBundle.userList ?? []);
  }

  /** ManupulateMovementUsers: appends the employees and selects every option with their number. */
  function addEmployees(added: Employee[]) {
    const all = [...employees, ...added];
    const names = new Set(added.map((e) => e.USERNAME));
    setEmployees(all);
    setChosen((current) => all.map((_, i) => String(i)).filter((i) => current.includes(i) || names.has(all[Number(i)].USERNAME)));
  }

  /** createCloserRequestArray: the rows the table shows, read as the page reads them. */
  function closerRequests() {
    const table = subTableRef.current?.querySelector<HTMLTableElement>("#tableSub");
    if (!table) return null;
    const list: Record<string, string | boolean>[] = [];
    for (let i = 1; i < table.rows.length; i++) {
      const cells = table.rows[i].cells;
      // The original fails on the "No data available" row, and nothing is sent.
      if (cells.length < 6) return null;
      const id = cells[0].innerText;
      const date = cells[1].innerText;
      const inCheck = cells[3].querySelector<HTMLInputElement>("input");
      const outCheck = cells[5].querySelector<HTMLInputElement>("input");
      list.push({
        // The bulk page names the id differently in its IN entries only.
        [bulk ? "PRE_MOVEMENT_BULK_ID" : "MOVEMENT_ID"]: id,
        MOVEMENT_DATE: date,
        MOVEMENT_DATE_IN: closerDateTime(date, cells[2].querySelector("input")?.value ?? ""),
        ...(inCheck ? { PICK_TO_ATTENDACE: inCheck.checked } : {}),
      });
      list.push({
        MOVEMENT_ID: id,
        MOVEMENT_DATE: date,
        MOVEMENT_DATE_OUT: closerDateTime(date, cells[4].querySelector("input")?.value ?? ""),
        ...(outCheck ? { PICK_TO_ATTENDACE: outCheck.checked } : {}),
      });
    }
    return list;
  }

  async function submitClosures() {
    const list = closerRequests();
    if (!list) return;
    const closure = {
      VEHICLE_NUMBER: vehicle.vehicleNo,
      STARTING_MILE_METER: vehicle.startingMileMeter,
      START_TIME: vehicle.startTime,
      ENDING_MILE_METER: vehicle.endingMileMeter,
      END_TIME: vehicle.endTime,
      REMARKS: vehicle.remark,
      DESTINATION: destination,
      REASON: reason,
      [bulk ? "PRE_MOVEMENT_BULK_ID" : "PRE_MOVEMENT_ID"]: movementId,
    };
    const data = new FormData();
    data.append("MovementClosureList", JSON.stringify(list));
    data.append("MovementClosureDic", JSON.stringify(closure));
    if (bulk) {
      const users = employees.filter((_, i) => chosen.includes(String(i))).map((e) => e.USERNAME);
      data.append("userList", JSON.stringify(users));
    }
    const result = await ajax(amsPost(bulk ? "Attendance/SubmitPostmovementBulk" : "Attendance/SaveMovementCloserRequests", data));
    if (result.isSuccess) {
      await sweetAlert({ title: "Success!", text: "Movement Closures Created Sucessfully", type: "success" });
      window.location.reload();
    } else {
      await sweetAlert({
        title: "Sorry,Error Occured.",
        text: "Error Occurred In Creating Movement Closers..!!",
        type: "error",
      });
    }
  }

  const timeCell = (index: number, key: keyof CloserTimes, placeholder: string) => (
    <span style={{ position: "relative" }}>
      <BootstrapTimepicker
        type="text"
        readOnly={bulk}
        className="form-control timepicker"
        vertical={bulk ? "bottom" : "auto"}
        placeholder={placeholder}
        value={times[index]?.[key] ?? ""}
        onChange={(value) => setTime(index, key, value)}
      />
    </span>
  );

  const closerIndex = (row: Closer) => closers?.indexOf(row) ?? -1;
  const closerColumns: LegacyColumn<Closer>[] = [
    { title: "MOVEMENT ID", thClassName: "d-none", data: movementIdOf, cellClass: always("d-none") },
    { title: "DATE", scope: "col", data: (r) => r.DATE },
    { title: "IN TIME", scope: "col", data: () => "", render: (r) => timeCell(closerIndex(r), "inTime", "Start") },
    { title: "PICK TO ATTENDACE", scope: "col", data: () => "", render: () => <input type="checkbox" className="attendacePick" /> },
    { title: "OUT TIME", scope: "col", data: () => "", render: (r) => timeCell(closerIndex(r), "outTime", "End") },
    { title: "PICK TO ATTENDACE", scope: "col", data: () => "", render: () => <input type="checkbox" className="attendacePick" /> },
  ];

  const vehicleInput = (key: keyof Vehicle, name: string) => (
    <input
      id={key}
      name={name}
      type="text"
      placeholder=""
      className="form-control input-md"
      value={vehicle[key]}
      onChange={(e) => setVehicleField(key, e.target.value)}
    />
  );

  const addDialog = (
    <BootstrapModal
      id="modalAddElement"
      labelledBy="modalRequestDetailsLabel"
      open={open.modalAddElement}
      onClose={() => show("modalAddElement", false)}
    >
      <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content min-height-70 min-width-70">
          <div className="modal-header modal-header-success">
            <h5 className="modal-title">Movement Closure</h5>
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
                      <div className="col-md-4 pad-form-data">
                        <div className="form-group">
                          <label htmlFor="depatureDate">Departure Date</label>
                          <BootstrapDatepicker
                            readOnly
                            className="form-control datepicker"
                            id="depatureDate"
                            placeholder="Start"
                            format="yyyy/mm/dd"
                            value={departureDate}
                            onChange={setDepartureDate}
                          />
                        </div>
                      </div>
                      <div className="col-md-4 pad-form-data">
                        <div className="form-group">
                          <label htmlFor="returnDate">Return Date</label>
                          <BootstrapDatepicker
                            readOnly
                            className="form-control datepicker"
                            id="returnDate"
                            placeholder="End"
                            format="yyyy/mm/dd"
                            value={returnDate}
                            onChange={setReturnDate}
                          />
                        </div>
                      </div>
                      <div className="col-md-4 pad-form-data">
                        <div className="form-group">
                          <label>&nbsp;</label>
                          <button className="btn btn-success btnSubmitForm w-100" id="submit" onClick={loadApprovedMovements}>
                            Submit
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-12 card-sec">
                    <div className="col-md-12 table-responsive">
                      <LegacyDataTable
                        id="tableBasic"
                        className="table table-striped fullWidth"
                        columns={MOVEMENT_COLUMNS}
                        rows={movements}
                        initKey={movementsKey}
                        ordering={false}
                        onCellClick={(row, _cell, event) => {
                          if ((event.target as HTMLElement).closest(".icon-edit-data")) editMovement(row);
                        }}
                      />
                    </div>
                  </div>
                  <br />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </BootstrapModal>
  );

  return (
    <SelfRequestList
      heading={bulk ? "MOVEMENT CLOSURE BULK" : "MOVEMENT CLOSURE"}
      requestTypeId={bulk ? "14" : "7"}
      onCreateNew={() => show("modalAddElement", true)}
      addDialog={addDialog}
    >
      <BootstrapModal
        id="modalAddElement123"
        role="dialog"
        open={open.modalAddElement123}
        onClose={() => show("modalAddElement123", false)}
      >
        <div className="modal-dialog modal-dialog-centered modal-xl" role="document">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title" id="headerModalAddElement">
                {bulk ? "Edit Movement Closure Bulk" : "Edit Movement Closure"}
              </h5>
              <button type="button" className="close" data-dismiss="modal" aria-label="Close">
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <div className="modal-body">
              <div className="row">
                <div className="col-md-12">
                  <div className="row card-sec">
                    {bulk && (
                      <>
                        <div className="col-md-4 pad-form-data">
                          <div className="form-group has-feedback">
                            <label htmlFor="optionUsersBulk">Employees</label>
                            <BootstrapMultiSelect
                              id="optionUsersBulk"
                              groups={[
                                {
                                  label: null,
                                  options: employees.map((e, i) => ({ value: String(i), text: `${e.USERNAME}-${e.CALLING_NAME}` })),
                                },
                              ]}
                              value={chosen}
                              onChange={setChosen}
                              selectedTextFormat="values"
                            />
                          </div>
                        </div>
                        <br />
                      </>
                    )}
                    <div className="col-md-12" ref={subTableRef}>
                      <div className="col-md-12 table-responsive" style={bulk ? { overflow: "visible" } : undefined}>
                        <LegacyDataTable
                          id="tableSub"
                          className="table table-striped fullWidth"
                          columns={closerColumns}
                          rows={closers}
                          initKey={closersKey}
                          pageLength={35}
                          dom={bulk ? "lfrtip" : "Bfrtip"}
                          paging={!bulk}
                          info={!bulk}
                          autoWidth={false}
                        />
                      </div>
                    </div>
                    <br />
                    <div className="col-md-12" id="vehicleDetails" hidden={!vehicleShown}>
                      <div className="row mar-form-data">
                        <div className="col-md-4 pad-form-data">
                          <div className="form-group">
                            <label htmlFor="vehicleNo">Vehicle No</label>
                            {vehicleInput("vehicleNo", "vehicleNo")}
                          </div>
                        </div>
                        <div className="col-md-4 pad-form-data">
                          <div className="form-group">
                            <label htmlFor="startingMileMeter">Starting Mile Meter</label>
                            {vehicleInput("startingMileMeter", "startingMileMeter")}
                          </div>
                        </div>
                        <div className="col-md-4 pad-form-data" id="returnTimeDiv">
                          <div className="form-group">
                            <label htmlFor="startTime">Start Time</label>
                            <BootstrapTimepicker
                              readOnly
                              className={bulk ? "form-control timepicker1" : "form-control timepicker"}
                              horizontal={bulk ? "right" : "auto"}
                              vertical={bulk ? "bottom" : "auto"}
                              id="startTime"
                              placeholder="Start"
                              value={vehicle.startTime}
                              onChange={(value) => setVehicleField("startTime", value)}
                            />
                          </div>
                        </div>
                        <div className="col-md-4 pad-form-data">
                          <div className="form-group">
                            <label htmlFor="endingMileMeter">Ending Mile Meter</label>
                            {vehicleInput("endingMileMeter", "endingMileMeter")}
                          </div>
                        </div>
                        <div className="col-md-4 pad-form-data">
                          <div className="form-group">
                            <label htmlFor="endTime">End Time</label>
                            <BootstrapTimepicker
                              readOnly
                              className={bulk ? "form-control timepicker1" : "form-control timepicker"}
                              horizontal={bulk ? "right" : "auto"}
                              vertical={bulk ? "bottom" : "auto"}
                              id="endTime"
                              placeholder="End"
                              value={vehicle.endTime}
                              onChange={(value) => setVehicleField("endTime", value)}
                            />
                          </div>
                        </div>
                        <div className="col-md-4 pad-form-data">
                          <div className="form-group">
                            <label htmlFor="remark">Remark</label>
                            {vehicleInput("remark", "remark")}
                          </div>
                        </div>
                        <div className="col-md-4 pad-form-data">
                          <div className="form-group">
                            <label htmlFor="destination">Destination</label>
                            <input id="destination" name="destination" type="text" placeholder="" className="form-control input-md" value={destination} disabled readOnly />
                          </div>
                        </div>
                        <div className="col-md-4 pad-form-data">
                          <div className="form-group">
                            <label htmlFor="reason">Reason</label>
                            <input id="reason" name="reason" type="text" placeholder="" className="form-control input-md" value={reason} disabled readOnly />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button id="buttonSubmit" className="btn btn-primary" onClick={submitClosures}>
                Submit
              </button>
              <button type="button" className="btn btn-secondary" data-dismiss="modal">
                Close
              </button>
            </div>
          </div>
        </div>
      </BootstrapModal>
    </SelfRequestList>
  );
}
