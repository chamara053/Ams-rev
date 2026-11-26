export interface SelectOption {
  id: string;
  label: string;
  subLabel?: string;
}

export interface MyTaskFiltersState {
  employeeIds: string[];
  categoryIds: string[];
  startDate: string;
  endDate: string;
  statusIds: string[];
}

export const EMPLOYEE_OPTIONS: SelectOption[] = [
  { id: "41837", label: "41837-Amila", subLabel: "Electrical Engineer" },
  { id: "12459", label: "12459-Mr. Sandun", subLabel: "Software Engineer" },
  { id: "38128", label: "38128-Kamani", subLabel: "Electrical Superintendent" },
  { id: "38705", label: "38705-Kumarawadu", subLabel: "Electrical Superintendent" },
  { id: "30504", label: "30504-Thusitha", subLabel: "Administrative Coordinator" },
  { id: "39107", label: "39107-Ruwan", subLabel: "Electrical Superintendent" },
  { id: "34959", label: "34959-Thilani", subLabel: "Staff Coordinator" },
  { id: "46450", label: "46450-Pradeep", subLabel: "Store Keeper" },
  { id: "31901", label: "31901-Palitha", subLabel: "Electrical Superintendent" },
  { id: "34519", label: "34519-Tharanga", subLabel: "Administrative Coordinator" },
  { id: "31470", label: "31470-Dasanayaka", subLabel: "Electrical Superintendent" },
  { id: "25718", label: "25718-Nimal", subLabel: "Electrical Superintendent" },
  { id: "35520", label: "35520-Akhila", subLabel: "Engineer Assistant" },
  { id: "42889", label: "42889-Prabhath", subLabel: "Electrical Superintendent" },
  { id: "56804", label: "56804-Udayanga", subLabel: "Store Keeper" },
];

export const MY_TASK_CATEGORY_OPTIONS: SelectOption[] = [
  { id: "account-edit", label: "Account Edit Request" },
  { id: "account-request", label: "Account Request" },
  { id: "attendance-correction", label: "Attendance Correction Request" },
  { id: "leave-cancel", label: "Leave Cancel Request" },
  { id: "leave-request", label: "Leave Request" },
  { id: "lock-cancel", label: "Lock Cancel Request" },
  { id: "lock-request", label: "Lock Request" },
  { id: "movement-closure-bulk", label: "Movement Closure Bulk Request" },
  { id: "movement-closure", label: "Movement Closure Request" },
  { id: "post-work-holiday-bulk", label: "Post Work on Holiday Bulk Request" },
  { id: "post-work-holiday", label: "Post Work on Holiday Request" },
  { id: "pre-movement-bulk", label: "Pre Movement Bulk Request" },
  { id: "pre-movement", label: "Pre Movement Request" },
  { id: "pre-work-holiday-bulk", label: "Pre Work on Holiday Bulk Request" },
  { id: "pre-work-holiday", label: "Pre Work on Holiday Request" },
];

export const TASK_STATUS_OPTIONS: SelectOption[] = [
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "pending-approval", label: "Pending Approval" },
  { id: "pending-recommendation", label: "Pending Recommendation" },
];