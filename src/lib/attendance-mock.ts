export type RequestRow = {
  REFERENCE_NUMBER: string; REQUEST_TYPE: string; REQUESTER_F: string;
  CREATED_DTM: string; ASSIGNER_F: string; STATUS: string;
};

export const mockUsers = [
  { USERNAME: "41837", CALLING_NAME: "Amila", DESIGNATION: "Electrical Engineer" },
  { USERNAME: "12459", CALLING_NAME: "Sandun", DESIGNATION: "Software Engineer" },
  { USERNAME: "30504", CALLING_NAME: "Thusitha", DESIGNATION: "Administrative Coordinator" },
];

export const mockRows: RequestRow[] = [
  { REFERENCE_NUMBER: "REQ-0001", REQUEST_TYPE: "Pre Movement Request", REQUESTER_F: "41837-Amila",
    CREATED_DTM: "2026/10/05", ASSIGNER_F: "12459-Sandun", STATUS: "Pending Approval" },
  { REFERENCE_NUMBER: "REQ-0002", REQUEST_TYPE: "Pre Movement Request", REQUESTER_F: "41837-Amila",
    CREATED_DTM: "2026/10/08", ASSIGNER_F: "12459-Sandun", STATUS: "Approved" },
];

export const mockMovements = [
  { ref: "MOV-0001", departure: "2026/10/05", ret: "2026/10/05", destination: "Kurunegala", reason: "Site visit" },
  { ref: "MOV-0002", departure: "2026/10/08", ret: "2026/10/08", destination: "Colombo", reason: "Meeting" },
];

export const mockHolidays = [
  { ref: "WOH-0001", date: "2026/10/04", tasks: "Breakdown repair" },
  { ref: "WOH-0002", date: "2026/10/11", tasks: "Meter reading" },
];

export const leaveBalances = [
  { type: "Annual leaves", used: 0, total: 14, label: "remaining for 2026" },
  { type: "Casual leaves", used: 0, total: 7, label: "remaining for 2026" },
  { type: "Sick leaves", used: 0, total: 21, label: "remaining for 2026" },
  { type: "Election leave", used: 0, total: 2, label: "remaining for election" },
  { type: "TU - Leave", used: 0, total: 1, label: "remaining for 2026" },
  { type: "Short leave", used: 0, total: 2, label: "remaining for 2026-Oct" },
  { type: "Duty leave", used: 0, total: 0, label: "" },
  { type: "Nopay leaves", used: 0, total: 0, label: "" },
  { type: "Non approved nopay", used: 0, total: 0, label: "" },
  { type: "Lieu Leaves", used: 0, total: 0, label: "" },
  { type: "Accident Leaves", used: 0, total: 0, label: "" },
];

export const leaveTable = [
  { type: "Annual leaves", eligible: 14 }, { type: "Casual leaves", eligible: 7 },
  { type: "Sick leaves", eligible: 21 }, { type: "Election leave", eligible: 2 },
  { type: "TU - Leave", eligible: 1 }, { type: "Short leave", eligible: 24 },
  { type: "Duty leave", eligible: 100 }, { type: "Nopay leaves", eligible: 0 },
  { type: "Non approved nopay", eligible: 0 }, { type: "Lieu Leaves", eligible: 15 },
];