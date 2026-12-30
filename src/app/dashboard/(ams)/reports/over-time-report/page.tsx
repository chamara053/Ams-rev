import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Over Time Reports" };

const REPORTS = [
  { href: "/dashboard/reports/over-time-report/employees", label: "OverTime Report" },
  { href: "/dashboard/reports/over-time-report/skilled", label: "Over Time Report - Skilled Employee" },
  { href: "/dashboard/reports/over-time-report/nvq", label: "Over Time Report - NVQ Employee" },
  { href: "/dashboard/reports/over-time-report/casual", label: "Over Time Report - Casual Employee" },
];

// Report/overtimemanagement
export default function OverTimeReportsPage() {
  return (
    <div className="row">
      <div className="col-md-12">
        <div className="row">
          <div className="col-md-10 offset-md-1 card-sec-category">
            <div className="row mar-dash-main">
              {REPORTS.map((report) => (
                <div key={report.href} className="col-md-3 pad-dash-main">
                  <Link href={report.href}>
                    <div className="row align-items-center">
                      <div className="col-md-12 dash-main-inner align-self-center">
                        <div className="row minHgtDashItems">
                          <div className="col-md-12">
                            <p className="icon-dash  text-center">
                              <i className="fas fa-flag-checkered fa-2x text-center"></i>
                            </p>
                            <p className="dash-heading">{report.label}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
