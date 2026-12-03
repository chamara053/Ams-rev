"use client";

import React, { useState } from "react";
import {
  NOTIFICATION_ROWS,
  NotificationRequestKey,
  RegisterEmployeeFormData,
} from "@/types/user-registration";

const createDefaultNotifications = (): Record<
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

const INITIAL_PROFILE_DATA: RegisterEmployeeFormData = {
  username: "41837",
  gender: "Male",
  nameWithInitials: "A. Perera",
  nameRepresentedByInitials: "Amila Perera",
  callingName: "Amila",
  profilePhoto: null,
  epfNumber: "41837",
  locationId: "ECSC (Alawwa)",
  designationTypeId: "Executive Grades",
  designationId: "Electrical Engineer",
  employeeType: "Normal employee",
  dateOfBirth: "1990/07/10",
  nic: "901921234V",
  permanentAddress: "452, Narammala",
  distanceFromHomeToWorkKm: "18",
  personalMobile: "0711234567",
  personalLand: "",
  officialMobile: "0717654321",
  officialLand: "",
  personalEmail: "amila@gmail.com",
  officialEmail: "amila@ceb.lk",
  bankName: "Bank of Ceylon",
  bankAccountNumber: "1234567890",
  bankBranch: "Narammala",
  bankCode: "7010",
  branchCode: "452",
  passbookCopy: null,
  immediateSupervisorId: "",
  permanentRecruitmentDate: "2011/07/10",
  currentWorkingPlace: "ECSC (Alawwa)",
  recruitmentDateForCurrentPlace: "2015/03/01",
  previousWorkingPlaces: "AEE (Narammala)",
  haveSubordinates: true,
  notifications: createDefaultNotifications(),
};

const PROFILE_TABS = [
  "Personal Details",
  "Contact Details",
  "Bank Details",
  "Official Details",
  "Notification Details",
] as const;

type ProfileTab = (typeof PROFILE_TABS)[number];

export default function EditProfileModal({
  onClose,
}: {
  onClose: () => void;
}) {
  const [form, setForm] =
    useState<RegisterEmployeeFormData>(INITIAL_PROFILE_DATA);
  const [activeTab, setActiveTab] = useState<ProfileTab>(PROFILE_TABS[0]);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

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

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!form.callingName.trim()) {
      setStatusMessage({
        type: "error",
        text: "Calling Name is required.",
      });
      return;
    }

    setSaving(true);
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

      // Replace with your API endpoint when ready:
      // await axios.put("/api/profile", payload, {
      //   headers: { "Content-Type": "multipart/form-data" },
      // });

      setStatusMessage({
        type: "success",
        text: "Profile updated successfully.",
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Failed to update profile.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-title"
        className="flex max-h-full w-full max-w-6xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl"
      >
        <form onSubmit={handleSaveProfile} className="flex min-h-0 flex-col">
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
            <h2 id="edit-profile-title" className="text-base font-semibold text-gray-800">
              Edit Profile
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close edit profile form"
              className="rounded px-2 py-1 text-xl leading-none text-gray-500 hover:bg-gray-100 hover:text-gray-800"
            >
              &times;
            </button>
          </div>

          <div className="flex gap-1 overflow-x-auto border-b border-gray-200 px-3 pt-2">
            {PROFILE_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                onClick={() => setActiveTab(tab)}
                className={`shrink-0 border-b-2 px-3 py-2 text-xs font-medium transition ${
                  activeTab === tab
                    ? "border-[#7a161d] text-[#7a161d]"
                    : "border-transparent text-gray-500 hover:text-gray-800"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {statusMessage && (
            <div
              role="status"
              className={`rounded border px-3 py-2 text-xs ${
                statusMessage.type === "success"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                  : "border-red-300 bg-red-50 text-red-700"
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          <div className="min-h-0 overflow-y-auto p-4">
          {activeTab === "Personal Details" && <section className="rounded border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 border-b border-gray-100 pb-2 text-sm font-semibold text-gray-800">
              Personal Details
            </h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Username
                </label>
                <input
                  type="text"
                  value={form.username}
                  disabled
                  className="h-8 w-full rounded border border-gray-300 bg-gray-100 px-2.5 text-xs text-gray-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Gender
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
                  <option value="Other">Other</option>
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
                  className="w-full text-xs text-gray-600 file:mr-2 file:rounded file:border file:border-gray-300 file:bg-gray-100 file:px-2.5 file:py-1 file:text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  EPF Number
                </label>
                <input
                  type="text"
                  value={form.epfNumber}
                  onChange={(e) => updateField("epfNumber", e.target.value)}
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Date of Birth
                </label>
                <input
                  type="text"
                  value={form.dateOfBirth}
                  onChange={(e) => updateField("dateOfBirth", e.target.value)}
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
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
                  rows={2}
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
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>
            </div>
          </section>}

          {activeTab === "Contact Details" && <section className="rounded border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 border-b border-gray-100 pb-2 text-sm font-semibold text-gray-800">
              Contact Details
            </h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Personal Mobile Number
                </label>
                <input
                  type="text"
                  value={form.personalMobile}
                  onChange={(e) =>
                    updateField("personalMobile", e.target.value)
                  }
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
                  onChange={(e) =>
                    updateField("officialMobile", e.target.value)
                  }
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
                  className="h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </div>
            </div>
          </section>}

          {activeTab === "Bank Details" && <section className="rounded border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 border-b border-gray-100 pb-2 text-sm font-semibold text-gray-800">
              Bank Details
            </h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Bank Name
                </label>
                <input
                  type="text"
                  value={form.bankName}
                  onChange={(e) => updateField("bankName", e.target.value)}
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
                  className="w-full text-xs text-gray-600 file:mr-2 file:rounded file:border file:border-gray-300 file:bg-gray-100 file:px-2.5 file:py-1 file:text-xs"
                />
              </div>
            </div>
          </section>}

          {activeTab === "Official Details" && <section className="rounded border border-gray-200 bg-white p-4 shadow-sm">
            <h3 className="mb-3 border-b border-gray-100 pb-2 text-sm font-semibold text-gray-800">
              Official Details
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <label className="text-xs font-medium text-gray-700">
                Immediate Supervisor
                <input
                  type="text"
                  value={form.immediateSupervisorId}
                  onChange={(event) =>
                    updateField("immediateSupervisorId", event.target.value)
                  }
                  className="mt-1 h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </label>
              <label className="text-xs font-medium text-gray-700">
                Permanent Recruitment Date
                <input
                  type="text"
                  value={form.permanentRecruitmentDate}
                  onChange={(event) =>
                    updateField("permanentRecruitmentDate", event.target.value)
                  }
                  className="mt-1 h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </label>
              <label className="text-xs font-medium text-gray-700">
                Current Working Place
                <input
                  type="text"
                  value={form.currentWorkingPlace}
                  onChange={(event) =>
                    updateField("currentWorkingPlace", event.target.value)
                  }
                  className="mt-1 h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </label>
              <label className="text-xs font-medium text-gray-700">
                Recruitment Date for Current Place
                <input
                  type="text"
                  value={form.recruitmentDateForCurrentPlace}
                  onChange={(event) =>
                    updateField(
                      "recruitmentDateForCurrentPlace",
                      event.target.value
                    )
                  }
                  className="mt-1 h-8 w-full rounded border border-gray-300 px-2.5 text-xs"
                />
              </label>
              <label className="text-xs font-medium text-gray-700">
                Previous Working Places
                <textarea
                  rows={2}
                  value={form.previousWorkingPlaces}
                  onChange={(event) =>
                    updateField("previousWorkingPlaces", event.target.value)
                  }
                  className="mt-1 w-full rounded border border-gray-300 p-2 text-xs"
                />
              </label>
              <label className="flex items-center gap-2 self-center text-xs font-medium text-gray-700">
                <input
                  type="checkbox"
                  checked={form.haveSubordinates}
                  onChange={(event) =>
                    updateField("haveSubordinates", event.target.checked)
                  }
                  className="h-4 w-4 accent-[#7a161d]"
                />
                Has subordinates
              </label>
            </div>
          </section>}

          {activeTab === "Notification Details" && <section className="rounded border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 border-b border-gray-100 pb-2 text-sm font-semibold text-gray-800">
              Notification Details
            </h2>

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
                            className={`h-6 w-16 rounded px-2 text-[11px] font-medium text-white ${
                              setting.sms ? "bg-emerald-600" : "bg-[#7a161d]"
                            }`}
                          >
                            {setting.sms ? "On" : "Disable"}
                          </button>
                        </td>
                        <td className="border border-gray-200 px-3 py-1.5">
                          <button
                            type="button"
                            onClick={() => toggleNotification(row.key, "email")}
                            className={`h-6 w-16 rounded px-2 text-[11px] font-medium text-white ${
                              setting.email ? "bg-emerald-600" : "bg-[#7a161d]"
                            }`}
                          >
                            {setting.email ? "On" : "Disable"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>}
          </div>

          <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-gray-300 px-4 py-2 text-xs text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={activeTab === PROFILE_TABS[0]}
                onClick={() =>
                  setActiveTab(PROFILE_TABS[PROFILE_TABS.indexOf(activeTab) - 1])
                }
                className="rounded border border-gray-300 px-4 py-2 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Previous
              </button>
              {activeTab !== PROFILE_TABS[PROFILE_TABS.length - 1] ? (
                <button
                  type="button"
                  onClick={() =>
                    setActiveTab(
                      PROFILE_TABS[PROFILE_TABS.indexOf(activeTab) + 1]
                    )
                  }
                  className="rounded bg-[#7a161d] px-4 py-2 text-xs font-medium text-white hover:bg-[#9e1b24]"
                >
                  Next
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded bg-[#7a161d] px-4 py-2 text-xs font-medium text-white hover:bg-[#9e1b24] disabled:opacity-50"
                >
                  {saving ? "Updating..." : "Update Profile"}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}