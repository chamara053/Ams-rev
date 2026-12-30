import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import AmsUnavailable from "@/components/layout/AmsUnavailable";
import { loadDashboard } from "@/services/ams/dashboard";
import { toAppRoute } from "@/lib/routes";

// Absolute, because the layout's template does not reach a page of its own segment.
export const metadata: Metadata = { title: { absolute: "Dashboard | CEB AMS" } };

// The original Main/categoryselect page. The cards and tiles come from AMS for this user, so
// they stream in behind Suspense while the frame shows straight away.
export default function DashboardPage() {
  return (
    <Suspense>
      <DashboardCards />
    </Suspense>
  );
}

async function DashboardCards() {
  const outcome = await loadDashboard();
  if (outcome.kind === "expired") redirect("/api/auth/logout");
  if (outcome.kind === "failed") return <AmsUnavailable failure={outcome.failure} />;

  return (
    <div className="row">
      <div className="col-md-12">
        <div className="row">
          {outcome.cards.map((card) => (
            <div key={card.heading} className="col-md-10 offset-md-1 card-sec-category">
              <div className="row mar-dash-main">
                <div className="col-md-12  padding-vertical-0">
                  <h5 className="mar-bottom-4">{card.heading}</h5>
                </div>
              </div>
              <hr className="auto-margin" />
              <div className="row mar-dash-main">
                {card.tiles.map((tile) => (
                  <div key={tile.href} className="col-md-2 pad-dash-main">
                    <Link href={toAppRoute(tile.href)}>
                      <div className="row align-items-center">
                        <div className="col-md-12 dash-main-inner align-self-center">
                          <div className="row minHgtDashItems">
                            <div className="col-md-12">
                              <p className="icon-dash  text-center">
                                <i className={tile.iconClass}></i>
                              </p>
                              <p className="dash-heading">{tile.label}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
