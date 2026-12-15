"use client";

// Attendance/employeepreworkonholiday and employeepreworkonholidaybulk: the user's requests to
// work on a holiday, and the dialog that builds a list of days and jobs to request, for the user
// or (bulk) for employees.
import { useEffect, useRef, useState } from "react";
import BootstrapDatepicker from "@/components/legacy/BootstrapDatepicker";
import BootstrapModal from "@/components/legacy/BootstrapModal";
import BootstrapMultiSelect, { type SelectGroup } from "@/components/legacy/BootstrapMultiSelect";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import { toYmdSlash } from "@/lib/dates";
import { sanitizeHtml } from "@/lib/sanitize-html";
import { amsPost } from "@/services/ams/client";
import type { MovementUser } from "./PreMovements";
import SelfRequestList, { people, type Person } from "./SelfRequestList";

interface HolidayWork {
  id: number;
  /** Bulk only. */
  employee?: string;
  date: string;
  job: string;
}

/** The single page knows the user from its hidden inputs; the bulk page has none. */
type Props = { bulk: false; user: MovementUser } | { bulk: true; user?: undefined };

export default function PreWorkOnHoliday({ bulk, user }: Props) {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();
  const [open, setOpen] = useState(false);
  const [employees, setEmployees] = useState<SelectGroup[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [workDate, setWorkDate] = useState("");
  const [job, setJob] = useState("");
  // tableDataList, and the rows on screen (null until the first Add writes the table). REMOVE
  // drops one row but every entry with its id, and ids can repeat after a removal.
  const [list, setList] = useState<HolidayWork[]>([]);
  const [shown, setShown] = useState<HolidayWork[] | null>(null);
  const tableRef = useRef<HTMLTableElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- today's date is only known in the browser
    setWorkDate(toYmdSlash(new Date()));
  }, []);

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

  // Add: AMS first checks that the day has no request yet.
  async function add() {
    const result = await ajax(
      bulk
        ? amsPost("Holiday/checkForExisitingBulkHolidays", { date: workDate, userList: selectedEmployees() })
        : amsPost("Holiday/checkForExisiting", { date: workDate }),
    );
    if (!result.isSuccess) {
      await sweetAlert({ title: `${result.errorMessage} ${result.errorShow}`, type: "warning" });
      return;
    }
    const names = bulk ? selectedEmployees() : [undefined];
    if (names.length === 0) sweetAlert({ title: "Required", text: "Please select an Employee", type: "warning" });
    // A day already in the list (for that employee) gets the new job instead of a second row.
    const next = list.map((r) => ({ ...r }));
    for (const employee of names) {
      const existing = next.find((r) => r.date === workDate && r.employee === employee);
      if (existing) existing.job = job;
      else next.push({ id: next.length + 1, employee, date: workDate, job });
    }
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
    const requests = rows.map((cells) =>
      bulk
        ? { EMPLOYEE_NUMBER: cells[1], DATE: cells[2], TASKS: cells[3] }
        : { DATE: cells[1], TASKS: cells[2], EMPLOYEE_NUMBER: user.serviceNo },
    );
    const data = new FormData();
    data.append("WorkOnHolidayRequestList", JSON.stringify(requests));
    const result = await ajax(
      amsPost(bulk ? "Holiday/submitWorkOnHolidayBulkRequests" : "Holiday/SaveWorkOnHolidayRequests", data),
    );
    if (result.isSuccess) {
      await sweetAlert({ title: "Success!", text: "Request Successfully Created..!!", type: "success" });
      window.location.reload();
    } else {
      await sweetAlert({ title: "Sorry,Error Occured.", text: "Error occurred..!!", type: "error" });
    }
  }

  const dateInput = (
    <BootstrapDatepicker
      id="workDate"
      name="workDate"
      type="text"
      className="form-control input-md"
      readOnly
      format="yyyy/mm/dd"
      autoclose
      value={workDate}
      onChange={setWorkDate}
    />
  );
  const jobInput = (
    <textarea id="job" name="job" className="form-control input-md" rows={5} value={job} onChange={(e) => setJob(e.target.value)} />
  );
  const addButton = (
    <button type="button" id="save" className="btn btn-outline-info w-100" onClick={add}>
      Add
    </button>
  );

  const dialog = (
    <BootstrapModal id="modalAddElement" labelledBy="modalRequestDetailsLabel" open={open} onClose={() => setOpen(false)}>
      <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content min-height-70 min-width-70">
          <div className="modal-header modal-header-success">
            <h5 className="modal-title">{bulk ? "Pre Work On Holiday" : "Work On Holiday"}</h5>
            <button type="button" className="close" data-dismiss="modal" aria-label="Close">
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <div className="modal-body min-height-70">
            <div className="row">
              <div className="col-md-12 pad-main">
                <div className="row">
                  {bulk ? (
                    <div className="col-md-12 card-sec">
                      <hr className="mar-hr" />
                      <div className="row mar-form-data">
                        <div className="col-md-4 pad-form-data">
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
                        <div className="col-md-2 pad-dash">
                          <div className="form-group has-feedback">
                            <label htmlFor="optionUsersBulk">Date</label>
                            {dateInput}
                          </div>
                        </div>
                        <div className="col-md-4 pad-dash">
                          <div className="form-group has-feedback">
                            <label htmlFor="optionUsersBulk">Job</label>
                            {jobInput}
                          </div>
                        </div>
                        <div className="col-md-2 pad-dash offset-10">{addButton}</div>
                      </div>
                      <br />
                    </div>
                  ) : (
                    <div className="col-md-12 card-sec">
                      <div className="row">
                        <div className="col-md-12">
                          <h5>PRE WORK ON HOLIDAY</h5>
                        </div>
                      </div>
                      <div className="row mar-form-data">
                        <div className="col-md-6 pad-form-data" hidden>
                          <input id="serviceNo" name="serviceNo" type="text" placeholder="Date" className="form-control input-md" defaultValue={user.serviceNo} hidden />
                          <input id="Name" name="Name" type="text" placeholder="Date" className="form-control input-md" defaultValue={user.name} hidden />
                          <input id="ImmUserName" name="ImmUserName" type="text" placeholder="Date" className="form-control input-md" defaultValue={user.immUserName} hidden />
                          <input id="designation" name="designation" type="text" placeholder="Date" className="form-control input-md" defaultValue={user.designation} hidden />
                        </div>
                      </div>
                      <div className="row mar-form-data">
                        <div className="col-md-2 pad-dash">{dateInput}</div>
                        <div className="col-md-4 pad-dash">{jobInput}</div>
                        <div className="col-md-2 pad-dash offset-2">{addButton}</div>
                      </div>
                    </div>
                  )}
                  <br />
                  <div className="col-md-12 card-sec">
                    <div className="col-md-12 table-responsive" id="tableDiv">
                      {shown && (
                        // The original also has table-striped here, but writes its rows outside a
                        // tbody, where the stripes don't apply.
                        <table className="table table-bordered fullWidth" ref={tableRef}>
                          <thead>
                            <tr>
                              <th className="d-none">Id</th>
                              {bulk && <th>Employee</th>}
                              <th scope="col">Date</th>
                              <th scope="col">Job Explained</th>
                              <th scope="col">Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {shown.map((row, i) => (
                              <tr key={i}>
                                <td className="d-none">{row.id}</td>
                                {bulk && <td> {row.employee} </td>}
                                <td> {row.date} </td>
                                <td dangerouslySetInnerHTML={{ __html: sanitizeHtml(row.job) }} />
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
      heading={bulk ? "PRE WORK ON HOLIDAY BULK" : "PRE WORK ON HOLIDAY"}
      requestTypeId={bulk ? "15" : "4"}
      autoclose
      onCreateNew={() => setOpen(true)}
      addDialog={dialog}
    />
  );
}
