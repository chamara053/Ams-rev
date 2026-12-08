import Link from "next/link";

type Tile = { label: string; href: string };
type Group = { title: string; tiles: Tile[] };

export default function LandingTiles({ groups }: { groups: Group[] }) {
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4">
      {groups.map((g) => (
        <section key={g.title} className="border-b-2 border-[#6f0f12] bg-white p-5 shadow">
          <h2 className="mb-4 border-b pb-2 text-xl font-medium">{g.title}</h2>
          <div className="flex flex-wrap gap-4">
            {g.tiles.map((t) => (
              <Link
                key={t.href}
                href={t.href}
                className="flex h-32 w-64 items-center justify-center border border-[#ffd800] bg-[#6f0f12] px-3 text-center font-bold text-white hover:brightness-110"
              >
                {t.label}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}