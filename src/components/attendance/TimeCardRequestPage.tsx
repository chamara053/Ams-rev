import { redirect } from "next/navigation";
import AmsUnavailable from "@/components/layout/AmsUnavailable";
import { loadPageFields } from "@/services/ams/pageFields";
import TimeCardReview from "./TimeCardReview";

// The hidden inputs the original page carries (optionUsers is the requester's number).
const REQUEST_INPUTS = [
  "fromDate",
  "basicDataId",
  "requestTypeId",
  "statusDataId",
  "statusId",
  "nextStatusId",
  "optionUsers",
] as const;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// The request's values come from the original page itself, as AMS renders them for this query.
export default async function TimeCardRequestPage({
  searchParams,
  editable,
}: {
  searchParams: SearchParams;
  editable: boolean;
}) {
  const query = await searchParams;
  const outcome = await loadPageFields(
    editable ? "Attendance/employeetimecardedit" : "Attendance/employeetimecardview",
    query,
    REQUEST_INPUTS,
  );
  if (outcome.kind === "expired") redirect("/api/auth/logout");
  if (outcome.kind === "failed") return <AmsUnavailable failure={outcome.failure} />;
  const f = outcome.fields;
  return (
    <TimeCardReview
      editable={editable}
      request={{
        fromDate: f.fromDate ?? "",
        basicDataId: f.basicDataId ?? "",
        requestTypeId: f.requestTypeId ?? "",
        statusDataId: f.statusDataId ?? "",
        statusId: f.statusId ?? "",
        nextStatusId: f.nextStatusId ?? "",
        employeeNumber: f.optionUsers ?? "",
      }}
    />
  );
}
