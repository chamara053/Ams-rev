"use client";

// The original Main/userregistration page.
import { EmployeeFormSections, useEmployeeForm, type NotificationRow } from "@/components/configuration/EmployeeForm";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import { amsPost } from "@/services/ams/client";

const NOTIFICATIONS: NotificationRow[] = [
  ["1", "Account request"],
  ["2", "Attendance request"],
  ["3", "Leave request"],
  ["5", "Movement request"],
  ["6", "Roster request"],
  ["4", "Work on holiday request"],
];

export default function RegisterEmployee() {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();
  const employee = useEmployeeForm();

  // NewUserAccountRequested: the new account is its own creator.
  async function submit() {
    const data = employee.formData(NOTIFICATIONS, (t) => ({
      CREATED_BY: t.inputUsername,
      CREATED_BY_NAME: t.inputCallingName,
    }));
    const result = await ajax(amsPost<unknown>("Main/NewUserAccountRequested", data));
    if (result.isSuccess) {
      await sweetAlert({ title: "Successfully added.", text: "Request has been added successfully", type: "success" });
    } else {
      await sweetAlert({ title: "Error", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
    }
    window.location.reload();
  }

  return (
    <div className="row">
      <div className="col-md-10 offset-md-1">
        <div className="row">
          <div className="col-md-12 card-sec mainRegistrationDiv">
            <h4>Register Employee</h4>
            <div className="col-md-12 pad-form-data">
              <div className="row mar-form-data">
                <EmployeeFormSections
                  form={employee.view}
                  notificationRows={NOTIFICATIONS}
                  notificationColumn="col-md-6"
                  notificationKeyClasses={false}
                  visible
                />
                <div className="col-md-12 card-sec" hidden id="requestToDiv">
                  <div className="col-md-12 pad-form-data">
                    <div className="row mar-form-data">
                      <div className="col-md-6 pad-form-data">
                        <div className="form-group" hidden>
                          <label>Request To Be Sent To&nbsp;&nbsp;:-&nbsp;&nbsp;&nbsp;&nbsp;</label>
                          <label id="requestTo"></label>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="col-md-12 pad-form-data">
                  <div className="text-right">
                    <h6 className="red-color">Do not use &apos; or &quot; characters in the inputs</h6>
                  </div>
                </div>
                <div className="col-md-12 pad-form-data">
                  <div className="text-right">
                    <button className="btn btn-secondary" id="cancel" name="cancel">
                      Cancel
                    </button>{" "}
                    <button id="buttonSubmit" name="addUser" className="btn btn-success" onClick={submit}>
                      Submit
                    </button>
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
