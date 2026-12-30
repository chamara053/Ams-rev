import { redirect } from "next/navigation";
import AmsUnavailable from "@/components/layout/AmsUnavailable";
import { loadPageFields } from "@/services/ams/pageFields";
import RosterView from "./RosterView";

// optionUsers is the requester, as "number-name".
const REQUEST_INPUTS = [
  "fromDate",
  "basicDataId",
  "requestTypeId",
  "statusDataId",
  "statusId",
  "nextStatusId",
  "editRoster",
  "locationId",
  "optionUsers",
] as const;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// The request's values come from the original page itself, as AMS renders them for this query.
export default async function RosterViewPage({ searchParams }: { searchParams: SearchParams }) {
  const outcome = await loadPageFields("Roster/employeerosterview", await searchParams, REQUEST_INPUTS);
  if (outcome.kind === "expired") redirect("/api/auth/logout");
  if (outcome.kind === "failed") return <AmsUnavailable failure={outcome.failure} />;
  const f = outcome.fields;
  return (
    <RosterView
      request={{
        fromDate: f.fromDate ?? "",
        basicDataId: f.basicDataId ?? "",
        requestTypeId: f.requestTypeId ?? "",
        statusDataId: f.statusDataId ?? "",
        statusId: f.statusId ?? "",
        nextStatusId: f.nextStatusId ?? "",
        editRoster: f.editRoster ?? "",
        locationId: f.locationId ?? "",
        user: f.optionUsers ?? "",
      }}
    />
  );
}
