import { redirect } from "next/navigation";
import AmsUnavailable from "@/components/layout/AmsUnavailable";
import { loadPageFields } from "@/services/ams/pageFields";
import PreMovements from "./PreMovements";

const USER_INPUTS = ["serviceNo", "Name", "ImmUserName", "designation"] as const;

// The user's number, name and designation are the ones AMS writes into the original page.
export default async function PreMovementsPage({ bulk }: { bulk: boolean }) {
  const outcome = await loadPageFields(
    bulk ? "Attendance/employeepremovementsbulk" : "Attendance/employeepremovements",
    {},
    USER_INPUTS,
  );
  if (outcome.kind === "expired") redirect("/api/auth/logout");
  if (outcome.kind === "failed") return <AmsUnavailable failure={outcome.failure} />;
  const f = outcome.fields;
  return (
    <PreMovements
      bulk={bulk}
      user={{ serviceNo: f.serviceNo ?? "", name: f.Name ?? "", immUserName: f.ImmUserName ?? "", designation: f.designation ?? "" }}
    />
  );
}
