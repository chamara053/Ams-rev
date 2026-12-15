"use client";

// Pieces the time card pages share: the row data AMS sends, the legend under the table and the
// "Select Option" dialog opened from a row's pencil icon.
import BootstrapModal from "@/components/legacy/BootstrapModal";
import { lastDayOfMonth, toYmdSlash } from "@/lib/dates";

export interface TimeCardRow {
  serviceNumber: string;
  dateValue: string;
  date: string;
  dayOfTheWeek: string;
  dateCss: string;
  inTime: string;
  outTime: string;
  backgroundCss: string;
  inCss: string;
  outCss: string;
  duration: string;
  remarks: string;
  swipesOption: string;
  swipesHistory: string;
  shift: string;
  remarksDetails: string;
  inRemarks: string;
  outRemarks: string;
  job: string;
  jobText: string;
  /** Read by the request review pages; AMS may leave them out. */
  swipeCss?: string;
  swipeLateInCss?: string;
  swipeLateOutCss?: string;
}

export const REPORT_NAME = "Finger Scan Details";

export const hiddenCell = () => "d-none";

/** The first and last day of an mm/yyyy month, as the pages send them (YYYY/MM/DD). */
export function monthRange(monthYear: string) {
  const [month, year] = monthYear.split("/").map((p) => parseInt(p, 10));
  return {
    startDate: toYmdSlash(new Date(year, month - 1, 1)),
    endDate: toYmdSlash(lastDayOfMonth(year, month - 1)),
  };
}

const LEGEND = [
  ["not-swiped-background", "Not Swiped"],
  ["saturday-background", "Saturday"],
  ["sunday-background", "Sunday"],
  ["holiday-background", "Holiday"],
  ["leave-background", "Leave"],
  ["late-background", "Late In/Out"],
] as const;

export function TimeCardLegend() {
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
                      {LEGEND.map(([css, label]) => (
                        <div key={css} className="col-md-2 pad-dash">
                          <div className="row">
                            <div className={`col-md-2 ${css} border-black-1`} />
                            <div className="col-md-9 offset-md-1 "> {label} </div>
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

// The Apply buttons open these pages in a new tab.
const OPTION_PAGES = [
  { id: "buttonLeaveData", className: "btn-outline-warning", label: "Apply Leave", href: "/dashboard/attendance/leaves" },
  {
    id: "buttonMovementData",
    className: "btn-outline-success",
    label: "Apply Movement",
    href: "/dashboard/attendance/movements/pre",
  },
  {
    id: "buttonCorrectionNew",
    className: "btn-outline-info",
    label: "Apply Correction",
    href: "/dashboard/attendance/correction",
  },
];

export function OptionModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <BootstrapModal id="optionModal" role="dialog" fade={false} open={open} onClose={onClose}>
      <div className="modal-dialog modal-lg" role="document">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Select Option</h5>
            <button type="button" className="close" data-dismiss="modal" aria-label="Close">
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <div className="modal-body">
            <div className="row mar-bottom-4">
              {OPTION_PAGES.map((page) => (
                <div key={page.id} className="col-md-4 pad-dash">
                  <button
                    type="button"
                    id={page.id}
                    className={`btn ${page.className} w-100`}
                    onClick={() => {
                      onClose();
                      window.open(page.href, "_blank")?.focus();
                    }}
                  >
                    {page.label}
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" data-dismiss="modal">
              Close
            </button>
          </div>
        </div>
      </div>
    </BootstrapModal>
  );
}
