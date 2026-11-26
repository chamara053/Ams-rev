export interface FlexibleOption {
  id: string;
  label: string;
}

export interface FlexibleRow {
  id: string;
  employee: string;
  inTime: string;
  outTime: string;
  flexibleDays: string;
  flexibleThreshold: string;
  lunchPeriod: string;
  shortLeaves: string;
  halfDays: string;
  validFrom: string;
  validTo: string;
}

export const FLEXIBLE_GRADE_OPTIONS: FlexibleOption[] = [
  { id: "clerical", label: "Clerical & Allied Grades" },
  { id: "executive", label: "Executive Grades" },
  { id: "junior-executive", label: "Junior Executive Grade" },
  { id: "middle-technical", label: "Middle Level Technical Grades" },
  { id: "non-technical", label: "Non Technical Service" },
  { id: "office", label: "Office Employee Service" },
  { id: "others", label: "Others" },
  { id: "skilled", label: "Skilled Field Technical Service" },
];

export const FLEXIBLE_DESIGNATION_OPTIONS: FlexibleOption[] = [
  { id: "administrative-coordinator", label: "Administrative Coordinator" },
  { id: "electrical-engineer", label: "Electrical Engineer" },
  { id: "call-center", label: "Call Center Operator" },
  { id: "cashier", label: "Cashier Clerk" },
  { id: "clerk", label: "Clerk" },
  { id: "data-entry", label: "Data Entry Operator" },
  { id: "security", label: "Security Guard" },
  { id: "staff-coordinator", label: "Staff Coordinator" },
  { id: "store-keeper", label: "Store Keeper" },
];

export const FLEXIBLE_EMPLOYEE_OPTIONS: FlexibleOption[] = [
  { id: "41825", label: "41825-Chamara" },
  { id: "30504", label: "30504-Thusitha" },
  { id: "34519", label: "34519-Tharanga" },
  { id: "31098", label: "31098-Chamari" },
  { id: "29968", label: "29968-Renuka" },
];
