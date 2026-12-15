"use client";

// Configuration/passwordchangeview: old, new and confirm fields and the Change button.
import { useState } from "react";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import { amsErrorText, amsPost } from "@/services/ams/client";

export default function ChangePassword() {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [enabled, setEnabled] = useState(false);

  // The original re-checks only when the new or confirm field changes, not the old one.
  const check = (next: string, confirm: string) =>
    setEnabled(confirm.length > 5 && confirm === next && oldPassword.length > 3);

  async function submit() {
    const result = await ajax(amsPost<unknown>("Configuration/PasswordChangeRequested", { oldPassword, newPassword }));
    if (result.isSuccess) {
      await sweetAlert({ title: "Success", text: "Password has been changed successfully !!!", type: "success" });
      window.location.reload();
    } else {
      await sweetAlert({ title: "Error", text: amsErrorText(result), type: "error" });
    }
  }

  return (
    <div className="row min-hgt-page">
      <div className="col-md-12 pad-page-dashboard">
        <div className="row">
          <div className="col-md-12 pad-left-sec left-sep animatedParent animateOnce" data-sequence="300">
            <div className="row mar-dash">
              <div className="col-md-12 pad-dash">
                <div className="row">
                  <div className="col-md-12 dash-inner main-nav-border right-border-1 top-border-1">
                    <div className="row">
                      <div className="col-md-2 pad-dash">
                        <div className="form-group">
                          <label htmlFor="inputStartDate">Old password</label>
                          <input
                            type="password"
                            id="inputOldPassword"
                            name="inputOldPassword"
                            className="form-control"
                            value={oldPassword}
                            onChange={(e) => setOldPassword(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="col-md-2 pad-dash">
                        <div className="form-group">
                          <label htmlFor="inputNewPassword">New password</label>
                          <input
                            type="password"
                            id="inputNewPassword"
                            name="inputNewPassword"
                            className="form-control"
                            value={newPassword}
                            onChange={(e) => {
                              setNewPassword(e.target.value);
                              check(e.target.value, confirmPassword);
                            }}
                          />
                        </div>
                      </div>
                      <div className="col-md-3 pad-dash">
                        <div className="form-group">
                          <label htmlFor="inputConfirmPassword">Confirm new password</label>
                          <input
                            type="password"
                            id="inputConfirmPassword"
                            name="inputConfirmPassword"
                            className="form-control"
                            value={confirmPassword}
                            onChange={(e) => {
                              setConfirmPassword(e.target.value);
                              check(newPassword, e.target.value);
                            }}
                          />
                        </div>
                      </div>
                      <div className="col-md-2 pad-dash">
                        <div className="form-group">
                          <label>&nbsp;</label>
                          <button
                            className="btn btn-secondary btnSubmitForm w-100"
                            id="buttonSubmit"
                            disabled={!enabled}
                            style={{ opacity: enabled ? "1" : "0.5" }}
                            onClick={submit}
                          >
                            Change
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
    </div>
  );
}
