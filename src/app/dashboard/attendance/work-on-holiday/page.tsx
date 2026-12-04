import LandingTiles from "@/components/attendance/LandingTiles";

export default function Page() {
  const b = "/dashboard/attendance/work-on-holiday";
  return (
    <LandingTiles groups={[
      { title: "Individual Work on Holiday Management", tiles: [
        { label: "Employee Pre Work on Holiday", href: `${b}/pre` },
        { label: "Employee Post Work on Holiday", href: `${b}/post` } ] },
      { title: "Bulk Work on Holiday Management", tiles: [
        { label: "Employee Pre Work on Holiday Bulk", href: `${b}/pre-bulk` },
        { label: "Employee Post Work on Holiday Bulk", href: `${b}/post-bulk` } ] },
    ]} />
  );
}