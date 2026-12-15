"use client";

// Attendance/employeepremovements and employeepremovementsbulk: the user's movement requests and
// the "Movement Register" dialog that requests a new one, for the user or (bulk) for employees.
import { useEffect, useState } from "react";
import BootstrapDatepicker from "@/components/legacy/BootstrapDatepicker";
import BootstrapModal from "@/components/legacy/BootstrapModal";
import BootstrapMultiSelect, { type SelectGroup } from "@/components/legacy/BootstrapMultiSelect";
import BootstrapSelect, { type SelectOption } from "@/components/legacy/BootstrapSelect";
import BootstrapTimepicker from "@/components/legacy/BootstrapTimepicker";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import { pad2, toYmdSlash } from "@/lib/dates";
import { amsPost } from "@/services/ams/client";
import type { AmsResult } from "@/types/ams";
import SelfRequestList, { people, type Person } from "./SelfRequestList";

/** The logged-in user, as AMS writes it into the page's hidden inputs. */
export interface MovementUser {
  serviceNo: string;
  name: string;
  immUserName: string;
  designation: string;
}

const MOVEMENT_TYPES: SelectOption[] = [
  { value: "Quick", text: "Quick" },
  { value: "Normal", text: "Normal" },
];

interface MovementForm {
  movementType: string;
  departureDate: string;
  departureTime: string;
  destination: string;
  reason: string;
  returnDate: string;
  returnTime: string;
  /** DisableEnableElements(returnDate, ...): the page disables it on load. */
  returnDateEnabled: boolean;
}

export default function PreMovements({ user, bulk }: { user: MovementUser; bulk: boolean }) {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();
  const [open, setOpen] = useState(false);
  const [employees, setEmployees] = useState<SelectGroup[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [form, setForm] = useState<MovementForm>({
    movementType: "Quick",
    departureDate: "",
    departureTime: "",
    destination: "",
    reason: "",
    returnDate: "",
    returnTime: "",
    returnDateEnabled: false,
  });

  useEffect(() => {
    const today = toYmdSlash(new Date());
    // eslint-disable-next-line react-hooks/set-state-in-effect -- today's date is only known in the browser
    setForm((f) => ({ ...f, departureDate: today, returnDate: today }));
  }, []);

  const set = <K extends keyof MovementForm>(key: K, value: MovementForm[K]) => setForm((f) => ({ ...f, [key]: value }));

  const warning = (result: AmsResult<unknown>) =>
    sweetAlert({ title: `${result.errorMessage} ${result.errorShow}`, type: "warning" });

  /** createEmployeeMovementObj (the bulk page leaves out USERNAME). */
  const movement = () => ({
    ...(bulk ? {} : { USERNAME: user.serviceNo }),
    DEPARTURE_DATE: form.departureDate,
    DEPARTURE_TIME: form.departureTime,
    RETURN_DATE: form.returnDate,
    RETURN_TIME: form.returnTime,
    DESTINATION: form.destination,
    REASON: form.reason,
    MOVEMENT_TYPE: form.movementType,
  });

  async function saveMovement() {
    const data = new FormData();
    data.append("preMovementDic", JSON.stringify(movement()));
    if (bulk) data.append("userList", JSON.stringify(selectedEmployees()));
    const result = await ajax(amsPost(bulk ? "Attendance/SubmitPremovementBulk" : "Attendance/PreMovementDataSubmitted", data));
    if (result.isSuccess) {
      await sweetAlert({ title: "Success!", text: "Movement Created Successfully", type: "success" });
      window.location.reload();
    } else {
      await sweetAlert({ title: "Sorry,Error Occured.", text: "Error Occurred In Creating Movement..!!", type: "error" });
    }
  }

  /** $("#optionUsersBulk").val(): the picked values in list order. */
  const selectedEmployees = () =>
    employees.flatMap((g) => g.options.map((o) => o.value)).filter((v) => chosen.includes(v));

  async function loadEmployees() {
    const result = await ajax(amsPost<Person[]>("Process/AllSubordinatesRequested", {}));
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error !", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
      return;
    }
    setEmployees([{ label: null, options: people(result.dataBundle) }]);
  }

  // The bulk page checks leave only, then saves.
  async function submitBulk() {
    setOpen(false);
    const leave = await ajax(
      amsPost<unknown[]>("Attendance/CheckForEmployeeLeaveBulk", {
        serviceNoList: selectedEmployees(),
        departDate: form.departureDate,
        returnDate: form.returnDate,
      }),
    );
    if (!leave.isSuccess || leave.dataBundle.length !== 0) return warning(leave);
    await saveMovement();
  }

  async function submit() {
    if (bulk) return submitBulk();
    setOpen(false);
    const range = { serviceNo: user.serviceNo, departDate: form.departureDate, returnDate: form.returnDate };
    const leave = await ajax(amsPost<unknown[]>("Attendance/CheckForEmployeeLeave", range));
    if (!leave.isSuccess || leave.dataBundle.length !== 0) return warning(leave);
    const overlap = await ajax(
      amsPost<unknown[]>("Attendance/CheckForOverlappigMovements", {
        ...range,
        departureTime: form.departureTime,
        returnTime: form.returnTime,
      }),
    );
    if (!overlap.isSuccess || overlap.dataBundle.length !== 0) return warning(overlap);
    await saveMovement();
  }

  /** The departure time's dp.change: the return time follows an hour later. */
  function departureTimePicked(value: string) {
    const [hours, minutes] = value.split(":").map(Number);
    const picked = new Date(2000, 1, 1, hours, minutes, 0, 0);
    picked.setHours(picked.getHours() + 1);
    set("returnTime", `${pad2(picked.getHours())}:${pad2(picked.getMinutes())}`);
  }

  const dialog = (
    <BootstrapModal id="modalAddElement" labelledBy="modalRequestDetailsLabel" open={open} onClose={() => setOpen(false)}>
      <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content min-height-70 min-width-70">
          <div className="modal-header modal-header-success">
            <h5 className="modal-title">Movement Register</h5>
            <button type="button" className="close" data-dismiss="modal" aria-label="Close">
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <div className="modal-body min-height-70">
            <div className="row">
              <div className="col-md-12 pad-main">
                <div className="row">
                  <div className="col-md-12 card-sec">
                    <hr className="mar-hr" />
                    <div className="row mar-form-data">
                      {bulk && (
                        <div className="col-md-6 pad-form-data">
                          <div className="form-group has-feedback">
                            <label htmlFor="optionUsersBulk">Employees</label>
                            <BootstrapMultiSelect
                              id="optionUsersBulk"
                              groups={employees}
                              value={chosen}
                              onChange={setChosen}
                              onShow={() => {
                                if (employees.length === 0) loadEmployees();
                              }}
                              selectedTextFormat="values"
                            />
                          </div>
                        </div>
                      )}
                      <div className="col-md-6 pad-form-data">
                        <div className="form-group has-feedback">
                          <label htmlFor="optionMovementType">Movement Type</label>
                          <BootstrapSelect
                            id="optionMovementType"
                            name="optionMovementType"
                            options={MOVEMENT_TYPES}
                            value={form.movementType}
                            onChange={(value) =>
                              setForm((f) => ({ ...f, movementType: value ?? "", returnDateEnabled: value !== "Quick" }))
                            }
                            selectClassName="form-control selectpicker show-tick"
                          />
                        </div>
                      </div>
                      <div className="col-md-6 pad-form-data" hidden>
                        <div className="form-group">
                          <input id="serviceNo" name="serviceNo" type="text" placeholder="Date" className="form-control input-md" defaultValue={user.serviceNo} hidden />
                          <input id="Name" name="Name" type="text" placeholder="Date" className="form-control input-md" defaultValue={user.name} hidden />
                          <input id="ImmUserName" name="ImmUserName" type="text" placeholder="Date" className="form-control input-md" defaultValue={user.immUserName} hidden />
                          <input id="designation" name="designation" type="text" placeholder="Date" className="form-control input-md" defaultValue={user.designation} hidden />
                        </div>
                      </div>
                      {!bulk && (
                        <div className="col-md-4 pad-form-data">
                          <div className="form-group">
                            <label htmlFor="serviceNo">Service No</label>
                            <input id="serviceNo" name="serviceNo" type="text" placeholder="Date" className="form-control input-md" defaultValue={user.serviceNo} disabled />
                          </div>
                        </div>
                      )}
                      <div className="col-md-6 pad-form-data">
                        <div className="form-group">
                          <label htmlFor="depatureDate">Departure Date</label>
                          <BootstrapDatepicker
                            readOnly
                            className="form-control datepicker"
                            id="depatureDate"
                            placeholder="Start"
                            format="yyyy/mm/dd"
                            value={form.departureDate}
                            onChange={(value) =>
                              setForm((f) => ({ ...f, departureDate: value, returnDate: f.movementType === "Quick" ? value : f.returnDate }))
                            }
                          />
                        </div>
                      </div>
                      <div className="col-md-6 pad-form-data">
                        <div className="form-group">
                          <label htmlFor="departureTime">Departure Time</label>
                          <BootstrapTimepicker
                            readOnly
                            className="form-control timepicker"
                            id="departureTime"
                            placeholder="Start"
                            value={form.departureTime}
                            onChange={(value) => set("departureTime", value)}
                            onDateChange={departureTimePicked}
                          />
                        </div>
                      </div>
                      <div className="col-md-6 pad-form-data">
                        <div className="form-group">
                          <label htmlFor="destination">Destination</label>
                          <input
                            id="destination"
                            required
                            name="destination"
                            type="text"
                            placeholder=""
                            className="form-control input-md"
                            value={form.destination}
                            onChange={(e) => set("destination", e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="col-md-6 pad-form-data">
                        <div className="form-group">
                          <label htmlFor="reason">Reason To Go</label>
                          <input
                            id="reason"
                            required
                            name="place"
                            type="text"
                            placeholder=""
                            className="form-control input-md"
                            value={form.reason}
                            onChange={(e) => set("reason", e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="col-md-6 pad-form-data">
                        <div className="form-group">
                          <label htmlFor="returnDate">Return Date</label>
                          <BootstrapDatepicker
                            readOnly
                            className="form-control datepicker"
                            id="returnDate"
                            placeholder="End"
                            format="yyyy/mm/dd"
                            disabled={!form.returnDateEnabled}
                            style={{ opacity: form.returnDateEnabled ? 1 : 0.5 }}
                            value={form.returnDate}
                            onChange={(value) => set("returnDate", value)}
                          />
                        </div>
                      </div>
                      <div className="col-md-6 pad-form-data" id="returnTimeDiv">
                        <div className="form-group">
                          <label htmlFor="returnTime">Return Time</label>
                          <BootstrapTimepicker
                            readOnly
                            className="form-control timepicker"
                            id="returnTime"
                            placeholder="End"
                            value={form.returnTime}
                            onChange={(value) => set("returnTime", value)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  <br />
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
      heading={bulk ? "MOVEMENT REGISTER BULK" : "MOVEMENT REGISTER"}
      requestTypeId={bulk ? "13" : "5"}
      onCreateNew={() => setOpen(true)}
      addDialog={dialog}
    />
  );
}
