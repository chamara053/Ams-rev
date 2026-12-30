import { redirect } from "next/navigation";
import AmsUnavailable from "@/components/layout/AmsUnavailable";
import { loadPageFields } from "@/services/ams/pageFields";
import AttendanceCorrection from "./AttendanceCorrection";

// The user's number, name and designation are the ones AMS writes into the original page.
export default async function AttendanceCorrectionPage() {
  const outcome = await loadPageFields("Attendance/employeeattendancecorrection", {}, ["serviceNo", "Name", "ImmUserName", "designation"]);
  if (outcome.kind === "expired") redirect("/api/auth/logout");
  if (outcome.kind === "failed") return <AmsUnavailable failure={outcome.failure} />;
  const f = outcome.fields;
  return (
    <AttendanceCorrection
      user={{ serviceNo: f.serviceNo ?? "", name: f.Name ?? "", immUserName: f.ImmUserName ?? "", designation: f.designation ?? "" }}
    />
  );
}
