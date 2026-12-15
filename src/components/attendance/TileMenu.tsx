import Link from "next/link";

// Attendance/movementmanagement and Attendance/workonholidaymanagement: fixed cards of tiles
// that link to the request pages.

export interface Tile {
  href: string;
  icon: string;
  label: string;
}

export interface TileCard {
  heading: string;
  tiles: Tile[];
}

function Card({ card }: { card: TileCard }) {
  return (
    <div className="col-md-10 offset-md-1 card-sec-category">
      <div className="row mar-dash-main">
        <div className="col-md-12 padding-vertical-0">
          <h5 className="mar-bottom-4">{card.heading}</h5>
        </div>
      </div>
      <hr className="mar-bottom-4" />
      <div className="row mar-dash-main">
        {card.tiles.map((tile) => (
          <div key={tile.href} className="col-md-3 pad-dash-main">
            <Link href={tile.href}>
              <div className="row align-items-center">
                <div className="col-md-12 dash-main-inner align-self-center">
                  <div className="row minHgtDashItems">
                    <div className="col-md-12">
                      <p className="icon-dash text-center">
                        <i className={`fas ${tile.icon} fa-3x text-center`}></i>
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
  );
}

/**
 * "separate": each card in its own col-md-12 (Movements); "shared": both cards in one
 * col-md-12, each in its own row (Work on Holiday).
 */
export default function TileMenu({ cards, layout }: { cards: TileCard[]; layout: "separate" | "shared" }) {
  if (layout === "separate") {
    return (
      <div className="row">
        {cards.map((card) => (
          <div key={card.heading} className="col-md-12">
            <div className="row">
              <Card card={card} />
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="row">
      <div className="col-md-12">
        {cards.map((card) => (
          <div key={card.heading} className="row">
            <Card card={card} />
          </div>
        ))}
      </div>
    </div>
  );
}
