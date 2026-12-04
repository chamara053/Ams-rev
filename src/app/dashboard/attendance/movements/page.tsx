import LandingTiles from "@/components/attendance/LandingTiles";

export default function Page() {
  const b = "/dashboard/attendance/movements";
  return (
    <LandingTiles groups={[
      { title: "Individual Movements", tiles: [
        { label: "Employee Pre Movements", href: `${b}/pre` },
        { label: "Employee Post Movements", href: `${b}/post` } ] },
      { title: "Bulk Movements", tiles: [
        { label: "Employee Pre Movements Bulk", href: `${b}/pre-bulk` },
        { label: "Employee Post Movements Bulk", href: `${b}/post-bulk` } ] },
    ]} />
  );
}