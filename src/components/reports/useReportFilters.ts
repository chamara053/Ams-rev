"use client";

// Filter lists the report pages fill from AMS the first time they are opened.
import { useEffect, useState } from "react";
import type { SelectGroup } from "@/components/legacy/BootstrapMultiSelect";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import { amsErrorText } from "@/services/ams/client";
import { getReportsApi } from "@/services/reports/reportsApi";
import type { AmsResult } from "@/types/reports";
import { currentMonth } from "./reportPage";

/** The alert the lists show when they fail to load; the View buttons' title is "Error". */
export function useLoadErrorAlert() {
  const sweetAlert = useSweetAlert();
  return (result: AmsResult<unknown>) =>
    sweetAlert({ title: "Error !", text: amsErrorText(result), type: "error" });
}

/** The month field: the current month, set in the browser so it follows the user's clock. */
export function useReportMonth() {
  const [month, setMonth] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setMonth(currentMonth()), 0);
    return () => clearTimeout(timer);
  }, []);
  return [month, setMonth] as const;
}

const ungrouped = (options: SelectGroup["options"]): SelectGroup[] => [{ label: null, options }];
const isEmpty = (groups: SelectGroup[]) => groups.every((g) => g.options.length === 0);

/** Designation types and designations as multiple selects; the types narrow the designations. */
export function useDesignationFilters() {
  const ajax = useAjax();
  const loadErrorAlert = useLoadErrorAlert();
  const [typeGroups, setTypeGroups] = useState<SelectGroup[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [designationGroups, setDesignationGroups] = useState<SelectGroup[]>([]);
  const [designations, setDesignations] = useState<string[]>([]);

  async function loadTypes() {
    if (!isEmpty(typeGroups)) return;
    const result = await ajax(getReportsApi().designationTypes());
    if (!result.isSuccess) return loadErrorAlert(result);
    setTypeGroups(ungrouped(result.dataBundle.map((t) => ({ value: t.DESIGNATION_TYPE_ID, text: t.DESIGNATION_TYPE }))));
  }

  async function loadDesignations() {
    if (!isEmpty(designationGroups)) return;
    const result = await ajax(getReportsApi().designationsOfTypes(types));
    if (!result.isSuccess) return loadErrorAlert(result);
    setDesignationGroups(ungrouped(result.dataBundle.map((d) => ({ value: d.DESIGNATION_ID, text: d.DESIGNATION }))));
  }

  function changeTypes(next: string[]) {
    setTypes(next);
    setDesignationGroups([]);
    setDesignations([]);
  }

  return {
    designations,
    typeSelect: {
      id: "optionDesignationTypes",
      groups: typeGroups,
      value: types,
      onChange: changeTypes,
      onShow: loadTypes,
      selectedTextFormat: "values",
    },
    designationSelect: {
      id: "optionDesignation",
      groups: designationGroups,
      value: designations,
      onChange: setDesignations,
      onShow: loadDesignations,
      selectedTextFormat: "values",
    },
  } as const;
}

/** The locations multiple select. The pages keep View disabled until a location is picked. */
export function useLocationFilter() {
  const ajax = useAjax();
  const loadErrorAlert = useLoadErrorAlert();
  const [groups, setGroups] = useState<SelectGroup[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [changed, setChanged] = useState(false);

  async function load() {
    if (!isEmpty(groups)) return;
    const result = await ajax(getReportsApi().loadLocations());
    if (!result.isSuccess) return loadErrorAlert(result);
    setGroups(ungrouped(result.dataBundle.map((l) => ({ value: l.LOCATION_ID, text: l.LOCATION }))));
  }

  return {
    locations,
    /** $("#optionLocations option:selected").text(): the names run together. */
    locationNames: groups
      .flatMap((g) => g.options)
      .filter((o) => locations.includes(o.value))
      .map((o) => o.text)
      .join(""),
    viewButton: { disabled: !changed, style: { opacity: changed ? "1" : "0.5" } },
    locationSelect: {
      id: "optionLocations",
      groups,
      value: locations,
      onChange: (next: string[]) => {
        setLocations(next);
        setChanged(true);
      },
      onShow: load,
    },
  };
}
