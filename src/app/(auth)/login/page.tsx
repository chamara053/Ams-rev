"use client";

// The original Main/Index login page.
import { useRef } from "react";
import { useRouter } from "next/navigation";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import { amsErrorText } from "@/services/ams/client";
import { FAILURE_MESSAGES } from "@/services/ams/failures";
import type { AmsResult } from "@/types/ams";

export default function LoginPage() {
  const router = useRouter();
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  async function checkLogin() {
    try {
      const result = await ajax(
        fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({ serviceNumber: usernameRef.current?.value, password: passwordRef.current?.value }),
        }).then((r) => r.json() as Promise<AmsResult<string | null>>),
      );
      if (result.isSuccess) {
        // A full page load, as on the original: nothing typed here or loaded for the previous
        // user stays in memory.
        window.location.assign(result.dataBundle ?? "/dashboard");
      } else {
        await sweetAlert({ title: "Error", text: amsErrorText(result), type: "error" });
      }
    } catch {
      await sweetAlert({ ...FAILURE_MESSAGES.offline, type: "error" });
    }
  }

  return (
    <div className="row min-hgt-login">
      <div className="col-md-12 pad-mob">
        <div className="row">
          <div className="col-md-6 offset-md-3">
            <div className="row align-items-center loginMainWrapper">
              <div className="col-md-6 backLoginLeft">
                <div className="row">
                  <div className="col-md-12">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/ams/images/logo.png" className="img-fluid national-logo" alt="national symbol" />
                    <h1 className="head-txt">CEB Attendance Management System</h1>
                  </div>
                </div>
              </div>
              <div className="col-md-6 login-box">
                <div className="row">
                  <div className="col-md-10 offset-md-1">
                    <h3>LOGIN</h3>
                    <div>
                      <div className="row">
                        <div className="col-md-12 form-group">
                          <input type="text" id="inputUsername" defaultValue="" className="form-control" ref={usernameRef} />
                        </div>
                      </div>
                      <div className="row">
                        <div className="col-md-12 form-group">
                          <input
                            type="password"
                            id="inputPassword"
                            defaultValue=""
                            className="form-control"
                            ref={passwordRef}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") checkLogin();
                            }}
                          />
                        </div>
                      </div>
                      <div className="col-md-12">
                        <a id="buttonLogin" className="btn btn-danger wild-btn" onClick={checkLogin}>
                          Login
                        </a>
                      </div>
                      <br />
                      <div className="col-md-12">
                        <a id="buttonRegisterMain" className="btn btn-success wild-btn" onClick={() => router.push("/register")}>
                          Register
                        </a>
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
