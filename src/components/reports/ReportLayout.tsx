import type { ReactNode } from "react";

// Cards the report pages have in common.

interface FiltersProps {
  title: string;
  children: ReactNode;
}

/** The card with the report's title, filters and buttons. */
export function ReportFilters({ title, children }: FiltersProps) {
  return (
    <div className="row">
      <div className="col-md-12  card-sec">
        <div className="row mar-dash">
          <div className="col-md-12 pad-dash">
            <div className="row">
              <div className="col-md-12 dash-inner main-nav-border">
                <div className="row">
                  <div className="col-md-12">
                    <h5>{title}</h5>
                  </div>
                </div>
                <hr className="mar-hr" />
                <div className="row mar-bottom-4">{children}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The same card one level deeper, as most of the over time pages write it. */
export function NestedReportFilters(props: FiltersProps) {
  return (
    <div className="row">
      <div className="col-md-12  pad-main">
        <ReportFilters {...props} />
      </div>
    </div>
  );
}

interface CardProps {
  id?: string;
  className?: string;
  children: ReactNode;
}

/** A card of the printed area. */
export function ReportCard({ id, className, children }: CardProps) {
  return (
    <div className="row">
      <div className="col-md-12  card-sec-report">
        <div className="row mar-dash">
          <div className="col-md-12 pad-dash">
            <div className="row">
              <div className={`col-md-12 dash-inner main-nav-border${className ? ` ${className}` : ""}`} id={id}>
                {children}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
