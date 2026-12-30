import { redirect } from "next/navigation";
import AmsUnavailable from "@/components/layout/AmsUnavailable";
import { loadPageFields } from "@/services/ams/pageFields";
import PreWorkOnHoliday from "./PreWorkOnHoliday";

// The user's number, name and designation are the ones AMS writes into the original page.
export default async function PreWorkOnHolidayPage() {
  const outcome = await loadPageFields("Attendance/employeepreworkonholiday", {}, ["serviceNo", "Name", "ImmUserName", "designation"]);
  if (outcome.kind === "expired") redirect("/api/auth/logout");
  if (outcome.kind === "failed") return <AmsUnavailable failure={outcome.failure} />;
  const f = outcome.fields;
  return (
    <PreWorkOnHoliday
      bulk={false}
      user={{ serviceNo: f.serviceNo ?? "", name: f.Name ?? "", immUserName: f.ImmUserName ?? "", designation: f.designation ?? "" }}
    />
  );
}
