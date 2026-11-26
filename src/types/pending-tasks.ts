export type ApprovalGroup = "Bulk Approval" | "Single Approval";

export interface RequestCategoryOption {
  id: string;
  label: string;
  group: ApprovalGroup;
}

export interface PendingTaskItem {
  id: string;
  reference: string;
  requestCategory: string;
  requester: string;
  requesterHref?: string;
  placeOfWork: string;
  requestedOn: string;
  assignTo: string;
  assignToHref?: string;
  currentStatus: string;
}

export const REQUEST_CATEGORY_OPTIONS: RequestCategoryOption[] = [
  // Bulk Approval (12 items)
  { id: "account-edit", label: "Account Edit Request", group: "Bulk Approval" },
  { id: "account-request", label: "Account Request", group: "Bulk Approval" },
  { id: "attendance-correction", label: "Attendance Correction Request", group: "Bulk Approval" },
  { id: "leave-cancel", label: "Leave Cancel Request", group: "Bulk Approval" },
  { id: "leave-request", label: "Leave Request", group: "Bulk Approval" },
  { id: "lock-cancel", label: "Lock Cancel Request", group: "Bulk Approval" },
  { id: "lock-request", label: "Lock Request", group: "Bulk Approval" },
  { id: "movement-closure-bulk", label: "Movement Closure Bulk Request", group: "Bulk Approval" },
  { id: "movement-closure", label: "Movement Closure Request", group: "Bulk Approval" },
  { id: "post-work-holiday", label: "Post Work on Holiday Request", group: "Bulk Approval" },
  { id: "pre-movement", label: "Pre Movement Request", group: "Bulk Approval" },
  { id: "pre-work-holiday", label: "Pre Work on Holiday Request", group: "Bulk Approval" },

  // Single Approval
  { id: "single-leave", label: "Single Leave Request", group: "Single Approval" },
  { id: "single-attendance", label: "Single Attendance Correction", group: "Single Approval" },
];

export const MOCK_PENDING_TASKS: PendingTaskItem[] = [
  {
    id: "1",
    reference: "LEACR/2025/178",
    requestCategory: "Leave Cancel Request",
    requester: "47198-Ishara",
    requesterHref: "#requester-47198",
    placeOfWork: "ECSC (Alawwa)",
    requestedOn: "11/26/2025 3:27:15 PM",
    assignTo: "41837-Amila",
    assignToHref: "#assign-41837",
    currentStatus: "Pending Approval",
  },
  {
    id: "2",
    reference: "LEACR/2025/187",
    requestCategory: "Leave Cancel Request",
    requester: "47198-Ishara",
    requesterHref: "#requester-47198",
    placeOfWork: "ECSC (Alawwa)",
    requestedOn: "12/3/2025 10:02:17 AM",
    assignTo: "41837-Amila",
    assignToHref: "#assign-41837",
    currentStatus: "Pending Approval",
  },
  {
    id: "3",
    reference: "LEA/2025/3522",
    requestCategory: "Leave Request",
    requester: "34523-pradeep",
    requesterHref: "#requester-34523",
    placeOfWork: "AEE (Narammala)",
    requestedOn: "11/26/2025 9:16:15 AM",
    assignTo: "41837-Amila",
    assignToHref: "#assign-41837",
    currentStatus: "Pending Approval",
  },
  {
    id: "4",
    reference: "LEA/2025/3524",
    requestCategory: "Leave Request",
    requester: "47198-Ishara",
    requesterHref: "#requester-47198",
    placeOfWork: "ECSC (Alawwa)",
    requestedOn: "11/26/2025 3:27:47 PM",
    assignTo: "41837-Amila",
    assignToHref: "#assign-41837",
    currentStatus: "Pending Approval",
  },
  {
    id: "5",
    reference: "LEA/2025/3525",
    requestCategory: "Leave Request",
    requester: "47198-Ishara",
    requesterHref: "#requester-47198",
    placeOfWork: "ECSC (Alawwa)",
    requestedOn: "11/26/2025 3:28:13 PM",
    assignTo: "41837-Amila",
    assignToHref: "#assign-41837",
    currentStatus: "Pending Approval",
  },
  {
    id: "6",
    reference: "LEA/2025/3526",
    requestCategory: "Leave Request",
    requester: "47198-Ishara",
    requesterHref: "#requester-47198",
    placeOfWork: "ECSC (Alawwa)",
    requestedOn: "11/26/2025 3:28:45 PM",
    assignTo: "41837-Amila",
    assignToHref: "#assign-41837",
    currentStatus: "Pending Approval",
  },
  {
    id: "7",
    reference: "LEA/2025/3527",
    requestCategory: "Leave Request",
    requester: "47198-Ishara",
    requesterHref: "#requester-47198",
    placeOfWork: "ECSC (Alawwa)",
    requestedOn: "11/26/2025 3:29:29 PM",
    assignTo: "41837-Amila",
    assignToHref: "#assign-41837",
    currentStatus: "Pending Approval",
  },
  {
    id: "8",
    reference: "LEA/2025/3542",
    requestCategory: "Leave Request",
    requester: "43678-Waruni",
    requesterHref: "#requester-43678",
    placeOfWork: "AEE (Narammala)",
    requestedOn: "12/1/2025 4:12:30 PM",
    assignTo: "41837-Amila",
    assignToHref: "#assign-41837",
    currentStatus: "Pending Approval",
  },
  {
    id: "9",
    reference: "LEA/2025/3544",
    requestCategory: "Leave Request",
    requester: "44651-Pushpika",
    requesterHref: "#requester-44651",
    placeOfWork: "AEE (Narammala)",
    requestedOn: "12/1/2025 4:54:09 PM",
    assignTo: "41837-Amila",
    assignToHref: "#assign-41837",
    currentStatus: "Pending Approval",
  },
  {
    id: "10",
    reference: "LEA/2025/3545",
    requestCategory: "Leave Request",
    requester: "44300-Lahiru",
    requesterHref: "#requester-44300",
    placeOfWork: "AEE (Narammala)",
    requestedOn: "12/2/2025 8:59:52 AM",
    assignTo: "41837-Amila",
    assignToHref: "#assign-41837",
    currentStatus: "Pending Approval",
  },
];