"use client";

// The original _Layout frame: header, profile menu and footer, with the original markup.
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { getReportsApi } from "@/services/reports/reportsApi";
import LegacyRuntime from "./LegacyRuntime";

const AVATAR_STYLE = `
  .ams-legacy .avatar {
      width: 50px;
      height: 50px;
      border-radius: 50%;
      object-fit: cover;
  }
`;

function LegacyHeader() {
  const [navOpen, setNavOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [callingName, setCallingName] = useState("");
  const itemRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    let alive = true;
    getReportsApi()
      .getSessionUser()
      .then((u) => alive && setCallingName(u.callingName));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (!itemRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("click", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menuOpen]);

  return (
    <div className="row">
      <div className="col-md-12 header-sty">
        <div className="row align-items-center">
          <div className="col-md-12 pad-header">
            <div className="row align-items-center">
              <div className="col-md-12">
                <div className="row">
                  <div className="col-md-12">
                    <nav className="navbar navbar-expand-lg navbar-light">
                      <Link className="navbar-brand" href="/dashboard">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/reports/images/mainlogo5.png" className="mainLogo" alt="logo" />
                        <span className="header-txt"> Attendance Management System</span>
                      </Link>
                      <button
                        className={`navbar-toggler${navOpen ? "" : " collapsed"}`}
                        type="button"
                        aria-controls="navbarSupportedContent"
                        aria-expanded={navOpen}
                        aria-label="Toggle navigation"
                        onClick={() => setNavOpen((o) => !o)}
                      >
                        <span className="navbar-toggler-icon" />
                      </button>
                      <div className={`collapse navbar-collapse${navOpen ? " show" : ""}`} id="navbarSupportedContent">
                        <ul className="navbar-nav ml-auto">
                          <li ref={itemRef} className={`nav-item dropdown${menuOpen ? " show" : ""}`}>
                            <style dangerouslySetInnerHTML={{ __html: AVATAR_STYLE }} />
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/reports/images/avatar.png" alt="Avatar" className="avatar" />{" "}
                            <a
                              className="navbar-brand dropdown-toggle font-15"
                              href="#"
                              id="navbarDropdown"
                              role="button"
                              aria-haspopup="true"
                              aria-expanded={menuOpen}
                              onClick={(e) => {
                                e.preventDefault();
                                setMenuOpen((o) => !o);
                              }}
                            >
                              <span className="Username" id="user_n">
                                Hi | {callingName}
                              </span>
                            </a>
                            <div className={`dropdown-menu prof-drop${menuOpen ? " show" : ""}`} aria-labelledby="navbarDropdown">
                              <Link className="dropdown-item" href="/dashboard/change-password">
                                Change password
                              </Link>
                              <Link className="dropdown-item" href="/dashboard/edit-profile">
                                Edit my profile
                              </Link>
                              <Link className="dropdown-item" href="/login">
                                Logout
                              </Link>
                            </div>
                          </li>
                        </ul>
                      </div>
                    </nav>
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

export default function LegacyShell({ children }: { children: ReactNode }) {
  return (
    <LegacyRuntime>
      <LegacyHeader />
      <div className="row">
        <div className="col-md-12 body-height">{children}</div>
      </div>
      <div className="row">
        <div className="col-md-12 slt-footer">
          <p>Powered by Sri Lanka Telecom</p>
        </div>
      </div>
    </LegacyRuntime>
  );
}
