"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import {
  NOTIFICATION_ROWS,
  NotificationRequestKey,
  RegisterEmployeeFormData,
} from "@/types/user-registration";

interface AddUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitSuccess?: () => void;
}

const createInitialNotifications = (): Record<
  NotificationRequestKey,
  { sms: boolean; email: boolean }
> => {
  return NOTIFICATION_ROWS.reduce(
    (acc, row) => {
      acc[row.key] = { sms: false, email: false };
      return acc;
    },
    {} as Record<NotificationRequestKey, { sms: boolean; email: boolean }>
  );
};

const INITIAL_FORM_STATE: RegisterEmployeeFormData = {
  username: "",
  gender: "Male",
  nameWithInitials: "",
  nameRepresentedByInitials: "",
  callingName: "",
  profilePhoto: null,
  epfNumber: "",
  locationId: "",
  designationTypeId: "",
  designationId: "",
  employeeType: "Normal employee",
  dateOfBirth: "1990/07/10",
  nic: "",
  permanentAddress: "",
  distanceFromHomeToWorkKm: "",
  personalMobile: "",
  personalLand: "",
  officialMobile: "",
  officialLand: "",
  personalEmail: "",
  officialEmail: "",
  bankName: "",
  bankAccountNumber: "",
  bankBranch: "",
  bankCode: "",
  branchCode: "",
  passbookCopy: null,
  immediateSupervisorId: "",
  permanentRecruitmentDate: "2011/07/10",
  currentWorkingPlace: "",
  recruitmentDateForCurrentPlace: "2010/07/10",
  previousWorkingPlaces: "N/A",
  haveSubordinates: false,
  notifications: createInitialNotifications(),
};

export default function AddUserModal({
  isOpen,
  onClose,
  onSubmitSuccess,
}: AddUserModalProps) {
  const [form, setForm] = useState<RegisterEmployeeFormData>(INITIAL_FORM_STATE);
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState(0);

  const steps = [
    "Personal Details",
    "Contact Details",
    "Bank Details",
    "Official Details",
    "Notifications",
  ];

  if (!isOpen) return null;

  const updateField = <K extends keyof RegisterEmployeeFormData>(
    key: K,
    value: RegisterEmployeeFormData[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const toggleNotification = (
    key: NotificationRequestKey,
    channel: "sms" | "email"
  ) => {
    setForm((prev) => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [key]: {
          ...prev.notifications[key],
          [channel]: !prev.notifications[key][channel],
        },
      },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!form.username.trim() || !form.callingName.trim()) {
      setValidationError("Please enter a username and calling name.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        if (val instanceof File) {
          payload.append(key, val);
        } else if (typeof val === "object" && val !== null) {
          payload.append(key, JSON.stringify(val));
        } else {
          payload.append(key, String(val ?? ""));
        }
      });

      // API Endpoint වෙත යැවීම:
      // await axios.post("/api/users", payload, {
      //   headers: { "Content-Type": "multipart/form-data" },
      // });

      setForm(INITIAL_FORM_STATE);
      setActiveStep(0);
      onSubmitSuccess?.();
      onClose();
    } catch {
      setValidationError("An error occurred while registering the user.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-user-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded bg-white shadow-2xl">
        {/* Top Maroon Header */}
        <div className="flex items-center justify-between bg-[#7a161d] px-4 py-2.5 text-white">
          <h2 id="add-user-modal-title" className="text-sm font-semibold">
            Add user
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded p-1 text-white/90 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Wizard Body */}
        <form
          id="register-employee-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto bg-gray-50 p-4"
        >
          <h1 className="text-lg font-medium text-gray-800">
            Register Employee
          </h1>

          {validationError && (
            <div className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">
              {validationError}
            </div>
          )}

          <nav aria-label="Registration steps" className="rounded border border-gray-200 bg-white p-3">
            <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {steps.map((step, index) => {
                const isActive = index === activeStep;
                const isComplete = index < activeStep;
                return (
                  <li key={step}>
                    <button
                      type="button"
                      onClick={() => setActiveStep(index)}
                      className={`flex w-full items-center gap-2 rounded px-2 py-2 text-left text-xs transition ${
                        isActive
                          ? "bg-[#7a161d] font-semibold text-white"
                          : isComplete
                            ? "bg-emerald-50 font-medium text-emerald-700"
                            : "bg-gray-50 text-gray-500 hover:bg-gray-100"
                      }`}
                      aria-current={isActive ? "step" : undefined}
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px]">
                        {isComplete ? "✓" : index + 1}
                      </span>
                      <span>{step}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* 1. Personal Details */}
          {activeStep === 0 && <section className="rounded border border-gray-200 bg-white p-4 shadow-sm">
            <h3 className="mb-3 border-b border-gray-100 pb-2 text-sm font-semibold text-gray-800">
              Personal Details
            </h3>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Username
                </label>
                <input
                  type="text"
                  value={form.username}
                  onChange={(e) => updateField("username", e.target.value)}
                  placeholder="username"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  GENDER
                </label>
                <select
                  value={form.gender}
                  onChange={(e) =>
                    updateField(
                      "gender",
                      e.target.value as RegisterEmployeeFormData["gender"]
                    )
                  }
                  className="h-8 w-full rounded border border-gray-300 bg-white px-2.5 text-xs"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Name With Initials
                </label>
                <input
                  type="text"
                  value={form.nameWithInitials}
                  onChange={(e) =>
                    updateField("nameWithInitials", e.target.value)
                  }
                  placeholder="Name With Initials"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Name Represented By Initials
                </label>
                <input
                  type="text"
                  value={form.nameRepresentedByInitials}
                  onChange={(e) =>
                    updateField("nameRepresentedByInitials", e.target.value)
                  }
                  placeholder="Name Represented By Initials"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Calling Name
                </label>
                <input
                  type="text"
                  value={form.callingName}
                  onChange={(e) => updateField("callingName", e.target.value)}
                  placeholder="Calling Name"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Profile Photo
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    updateField("profilePhoto", e.target.files?.[0] ?? null)
                  }
                  className="w-full text-xs text-gray-600 file:mr-2 file:rounded file:border file:border-gray-300 file:bg-gray-100 file:px-2.5 file:py-1 file:text-xs file:text-gray-800"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Employee Provident Fund Number
                </label>
                <input
                  type="text"
                  value={form.epfNumber}
                  onChange={(e) => updateField("epfNumber", e.target.value)}
                  placeholder="EPF Number"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Location
                </label>
                <select
                  value={form.locationId}
                  onChange={(e) => updateField("locationId", e.target.value)}
                  className="h-8 w-full rounded border border-gray-300 bg-gray-100 px-2.5 text-xs text-gray-600"
                >
                  <option value="">Nothing Selected</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Designation Type
                </label>
                <select
                  value={form.designationTypeId}
                  onChange={(e) =>
                    updateField("designationTypeId", e.target.value)
                  }
                  className="h-8 w-full rounded border border-gray-300 bg-gray-100 px-2.5 text-xs text-gray-600"
                >
                  <option value="">Nothing Selected</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Designation
                </label>
                <select
                  value={form.designationId}
                  onChange={(e) => updateField("designationId", e.target.value)}
                  className="h-8 w-full rounded border border-gray-300 bg-gray-100 px-2.5 text-xs text-gray-600"
                >
                  <option value="">Nothing Selected</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Employee type
                </label>
                <select
                  value={form.employeeType}
                  onChange={(e) => updateField("employeeType", e.target.value)}
                  className="h-8 w-full rounded border border-gray-300 bg-white px-2.5 text-xs"
                >
                  <option value="Normal employee">Normal employee</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Date of Birth
                </label>
                <input
                  type="text"
                  value={form.dateOfBirth}
                  onChange={(e) => updateField("dateOfBirth", e.target.value)}
                  placeholder="YYYY/MM/DD"
                  className="h-8 w-full rounded border border-gray-300 bg-gray-100 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  NIC
                </label>
                <input
                  type="text"
                  value={form.nic}
                  onChange={(e) => updateField("nic", e.target.value)}
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Permanent Address
                </label>
                <textarea
                  rows={3}
                  value={form.permanentAddress}
                  onChange={(e) =>
                    updateField("permanentAddress", e.target.value)
                  }
                  className="w-full rounded border border-gray-300 p-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Distance From Home To Work (km)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={form.distanceFromHomeToWorkKm}
                  onChange={(e) =>
                    updateField("distanceFromHomeToWorkKm", e.target.value)
                  }
                  placeholder="Distance From Home To Work"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
                <p className="mt-1 text-xs leading-snug text-red-600">
                  This distance will be used when calculating election leaves
                </p>
              </div>
            </div>
          </section>}

          {/* 2. Contact Details */}
          {activeStep === 1 && <section className="rounded border border-gray-200 bg-white p-4 shadow-sm">
            <h3 className="mb-3 border-b border-gray-100 pb-2 text-sm font-semibold text-gray-800">
              Contact Details
            </h3>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Personal Mobile Number
                </label>
                <input
                  type="text"
                  value={form.personalMobile}
                  onChange={(e) => updateField("personalMobile", e.target.value)}
                  placeholder="Personal Mobile"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Personal Land Number
                </label>
                <input
                  type="text"
                  value={form.personalLand}
                  onChange={(e) => updateField("personalLand", e.target.value)}
                  placeholder="Personal Land"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Official Mobile Number
                </label>
                <input
                  type="text"
                  value={form.officialMobile}
                  onChange={(e) => updateField("officialMobile", e.target.value)}
                  placeholder="Official Mobile"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Official Land Number
                </label>
                <input
                  type="text"
                  value={form.officialLand}
                  onChange={(e) => updateField("officialLand", e.target.value)}
                  placeholder="Official Land"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Personal Email
                </label>
                <input
                  type="email"
                  value={form.personalEmail}
                  onChange={(e) => updateField("personalEmail", e.target.value)}
                  placeholder="Personal Email"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Official Email
                </label>
                <input
                  type="email"
                  value={form.officialEmail}
                  onChange={(e) => updateField("officialEmail", e.target.value)}
                  placeholder="Official Email"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>
            </div>
          </section>}

          {/* 3. Bank Details */}
          {activeStep === 2 && <section className="rounded border border-gray-200 bg-white p-4 shadow-sm">
            <h3 className="mb-3 border-b border-gray-100 pb-2 text-sm font-semibold text-gray-800">
              Bank Details
            </h3>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Bank Name
                </label>
                <input
                  type="text"
                  value={form.bankName}
                  onChange={(e) => updateField("bankName", e.target.value)}
                  placeholder="Bank Name"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Bank Account Number
                </label>
                <input
                  type="text"
                  value={form.bankAccountNumber}
                  onChange={(e) =>
                    updateField("bankAccountNumber", e.target.value)
                  }
                  placeholder="Bank Account Number"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Bank Branch
                </label>
                <input
                  type="text"
                  value={form.bankBranch}
                  onChange={(e) => updateField("bankBranch", e.target.value)}
                  placeholder="Bank Branch"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Bank Code
                </label>
                <input
                  type="text"
                  value={form.bankCode}
                  onChange={(e) => updateField("bankCode", e.target.value)}
                  placeholder="Bank Code"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Branch Code
                </label>
                <input
                  type="text"
                  value={form.branchCode}
                  onChange={(e) => updateField("branchCode", e.target.value)}
                  placeholder="Branch Code"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Scanned Copy of first page in passbook
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) =>
                    updateField("passbookCopy", e.target.files?.[0] ?? null)
                  }
                  className="w-full text-xs text-gray-600 file:mr-2 file:rounded file:border file:border-gray-300 file:bg-gray-100 file:px-2.5 file:py-1 file:text-xs file:text-gray-800"
                />
              </div>
            </div>
          </section>}

          {/* 4. Official Details */}
          {activeStep === 3 && <section className="rounded border border-gray-200 bg-white p-4 shadow-sm">
            <h3 className="mb-3 border-b border-gray-100 pb-2 text-sm font-semibold text-gray-800">
              Official Details
            </h3>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Immediate Supervisor
                </label>
                <select
                  value={form.immediateSupervisorId}
                  onChange={(e) =>
                    updateField("immediateSupervisorId", e.target.value)
                  }
                  className="h-8 w-full rounded border border-gray-300 bg-gray-100 px-2.5 text-xs text-gray-600"
                >
                  <option value="">Nothing Selected</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Permanent Recruitment Date for CEB
                </label>
                <input
                  type="text"
                  value={form.permanentRecruitmentDate}
                  onChange={(e) =>
                    updateField("permanentRecruitmentDate", e.target.value)
                  }
                  className="h-8 w-full rounded border border-gray-300 bg-gray-100 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Current Working Place
                </label>
                <input
                  type="text"
                  value={form.currentWorkingPlace}
                  onChange={(e) =>
                    updateField("currentWorkingPlace", e.target.value)
                  }
                  placeholder="Current Working Place"
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Recruitment Date for Current Working Place
                </label>
                <input
                  type="text"
                  value={form.recruitmentDateForCurrentPlace}
                  onChange={(e) =>
                    updateField("recruitmentDateForCurrentPlace", e.target.value)
                  }
                  className="h-8 w-full rounded border border-gray-300 bg-gray-100 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Previous Working Places
                </label>
                <textarea
                  rows={3}
                  value={form.previousWorkingPlaces}
                  onChange={(e) =>
                    updateField("previousWorkingPlaces", e.target.value)
                  }
                  className="w-full rounded border border-gray-300 p-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Have Subordinates ?
                </label>
                <button
                  type="button"
                  onClick={() =>
                    updateField("haveSubordinates", !form.haveSubordinates)
                  }
                  className="mt-1 inline-flex h-7 w-20 items-center overflow-hidden rounded border border-gray-300 text-xs"
                >
                  <span
                    className={`flex h-full w-1/3 items-center justify-center ${
                      form.haveSubordinates ? "bg-emerald-600" : "bg-gray-200"
                    }`}
                  />
                  <span className="flex h-full w-2/3 items-center justify-center bg-white font-medium text-gray-800">
                    {form.haveSubordinates ? "Yes" : "No"}
                  </span>
                </button>
              </div>
            </div>
          </section>}

          {/* 5. Notification Details */}
          {activeStep === 4 && <section className="rounded border border-gray-200 bg-white p-4 shadow-sm">
            <h3 className="mb-3 border-b border-gray-100 pb-2 text-sm font-semibold text-gray-800">
              Notification Details
            </h3>

            <div className="max-w-2xl overflow-x-auto">
              <table className="w-full border-collapse border border-gray-200 text-left text-xs">
                <thead>
                  <tr className="bg-gray-50 text-gray-800">
                    <th className="border border-gray-200 px-3 py-2 font-semibold">
                      Notification Method
                    </th>
                    <th className="w-28 border border-gray-200 px-3 py-2 font-semibold">
                      SMS
                    </th>
                    <th className="w-28 border border-gray-200 px-3 py-2 font-semibold">
                      Email
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {NOTIFICATION_ROWS.map((row) => {
                    const setting = form.notifications[row.key];
                    return (
                      <tr key={row.key}>
                        <td className="border border-gray-200 px-3 py-2 text-gray-800">
                          {row.label}
                        </td>
                        <td className="border border-gray-200 px-3 py-1.5">
                          <button
                            type="button"
                            onClick={() => toggleNotification(row.key, "sms")}
                            className="inline-flex h-6 w-16 items-center overflow-hidden rounded border border-gray-300 text-[11px] font-medium"
                          >
                            {setting.sms ? (
                              <>
                                <span className="flex h-full flex-1 items-center justify-center bg-emerald-600 text-white">
                                  On
                                </span>
                                <span className="h-full w-3 bg-white" />
                              </>
                            ) : (
                              <>
                                <span className="h-full w-3 bg-white" />
                                <span className="flex h-full flex-1 items-center justify-center bg-[#7a161d] text-white">
                                  Disable
                                </span>
                              </>
                            )}
                          </button>
                        </td>
                        <td className="border border-gray-200 px-3 py-1.5">
                          <button
                            type="button"
                            onClick={() => toggleNotification(row.key, "email")}
                            className="inline-flex h-6 w-16 items-center overflow-hidden rounded border border-gray-300 text-[11px] font-medium"
                          >
                            {setting.email ? (
                              <>
                                <span className="flex h-full flex-1 items-center justify-center bg-emerald-600 text-white">
                                  On
                                </span>
                                <span className="h-full w-3 bg-white" />
                              </>
                            ) : (
                              <>
                                <span className="h-full w-3 bg-white" />
                                <span className="flex h-full flex-1 items-center justify-center bg-[#7a161d] text-white">
                                  Disable
                                </span>
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>}
        </form>

        {/* Bottom Action Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-gray-200 bg-white px-4 py-2.5">
          <button
            type="button"
            onClick={() => setActiveStep((step) => Math.max(0, step - 1))}
            disabled={activeStep === 0 || submitting}
            className="h-8 rounded border border-gray-300 bg-white px-4 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Back
          </button>
          {activeStep < steps.length - 1 ? (
            <button
              type="button"
              onClick={() => {
                setValidationError(null);
                setActiveStep((step) => Math.min(steps.length - 1, step + 1));
              }}
              disabled={submitting}
              className="h-8 rounded border border-[#7a161d] bg-[#7a161d] px-4 text-xs font-medium text-white transition hover:bg-[#9e1b24] disabled:opacity-50"
            >
              Next
            </button>
          ) : (
          <button
            type="submit"
            form="register-employee-form"
            disabled={submitting}
            className="h-8 rounded border border-emerald-500 bg-white px-4 text-xs font-medium text-emerald-600 transition hover:bg-emerald-50 disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit"}
          </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-8 rounded border border-red-400 bg-white px-4 text-xs font-medium text-red-500 transition hover:bg-red-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}