"use client";

import React, { useState } from "react";
import { User, X } from "lucide-react";

export type NotificationKey =
  | "account_request"
  | "attendance_request"
  | "leave_request"
  | "pre_work_holiday"
  | "pre_movement"
  | "roster_request"
  | "movement_closure"
  | "post_work_holiday"
  | "timecard_request"
  | "leave_cancel"
  | "account_edit";

export interface NotificationSetting {
  sms: boolean;
  email: boolean;
}

export interface EditProfileFormValues {
  username: string;
  gender: string;
  nameWithInitials: string;
  nameRepresentedByInitials: string;
  callingName: string;
  profilePhoto: File | null;
  profilePhotoPreview: string;
  dateOfBirth: string;
  nic: string;
  permanentAddress: string;
  distanceToWork: string;
  signatureImage: File | null;
  password: string;
  confirmPassword: string;

  epfNumber: string;
  location: string;
  designationType: string;
  designation: string;
  employeeType: string;

  personalMobile: string;
  personalLand: string;
  officialMobile: string;
  officialLand: string;
  personalEmail: string;
  officialEmail: string;

  bankName: string;
  bankAccountNumber: string;
  bankBranch: string;
  bankCode: string;
  branchCode: string;
  passbookCopy: File | null;

  immediateSupervisor: string;
  permanentRecruitmentDate: string;
  currentWorkingPlace: string;
  recruitmentDateForCurrentPlace: string;
  previousWorkingPlaces: string;
  haveSubordinates: boolean;

  notifications: Record<NotificationKey, NotificationSetting>;
}

const NOTIFICATION_ITEMS: { key: NotificationKey; label: string }[] = [
  { key: "account_request", label: "Account request" },
  { key: "attendance_request", label: "Attendance request" },
  { key: "leave_request", label: "Leave request" },
  { key: "pre_work_holiday", label: "Pre Work on holiday request" },
  { key: "pre_movement", label: "Pre movement request" },
  { key: "roster_request", label: "Roster request" },
  { key: "movement_closure", label: "Movement closure request" },
  { key: "post_work_holiday", label: "Post Work on holiday request" },
  { key: "timecard_request", label: "TimeCard request" },
  { key: "leave_cancel", label: "Leave cancel request" },
  { key: "account_edit", label: "Account edit request" },
];

const DEFAULT_VALUES: EditProfileFormValues = {
  username: "41837",
  gender: "Male",
  nameWithInitials: "M.A.A.D Dias",
  nameRepresentedByInitials: "Muthukuda Arachchige Amila Dilhan",
  callingName: "Amila",
  profilePhoto: null,
  profilePhotoPreview: "",
  dateOfBirth: "1984/09/15",
  nic: "198425900043",
  permanentAddress: "Ganewatta\nNikadalupotha",
  distanceToWork: "",
  signatureImage: null,
  password: "",
  confirmPassword: "",

  epfNumber: "41837",
  location: "AEE (Narammala)",
  designationType: "Executive Grades",
  designation: "Electrical Engineer",
  employeeType: "Normal Employee",

  personalMobile: "0714302218",
  personalLand: "0372264145",
  officialMobile: "0714302218",
  officialLand: "",
  personalEmail: "amiladilhandias@yahoo.com",
  officialEmail: "cenarammala@ceb.lk",

  bankName: "Sampath Bank",
  bankAccountNumber: "105556000696",
  bankBranch: "Vavuniya",
  bankCode: "7278",
  branchCode: "55",
  passbookCopy: null,

  immediateSupervisor: "41837-Amila",
  permanentRecruitmentDate: "2012/10/01",
  currentWorkingPlace: "AEE - Narammala",
  recruitmentDateForCurrentPlace: "2023/07/25",
  previousWorkingPlaces: "AEE- Puttalam",
  haveSubordinates: true,

  notifications: {
    account_request: { sms: true, email: false },
    attendance_request: { sms: true, email: false },
    leave_request: { sms: true, email: false },
    pre_work_holiday: { sms: true, email: false },
    pre_movement: { sms: true, email: false },
    roster_request: { sms: true, email: false },
    movement_closure: { sms: false, email: false },
    post_work_holiday: { sms: false, email: false },
    timecard_request: { sms: false, email: false },
    leave_cancel: { sms: false, email: false },
    account_edit: { sms: false, email: false },
  },
};

const REGISTRATION_VALUES: EditProfileFormValues = {
  ...DEFAULT_VALUES,
  username: "",
  gender: "Male",
  nameWithInitials: "",
  nameRepresentedByInitials: "",
  callingName: "",
  profilePhoto: null,
  profilePhotoPreview: "",
  dateOfBirth: "",
  nic: "",
  permanentAddress: "",
  distanceToWork: "",
  signatureImage: null,
  password: "",
  confirmPassword: "",
  epfNumber: "",
  location: "",
  designationType: "",
  designation: "",
  employeeType: "",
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
  immediateSupervisor: "",
  permanentRecruitmentDate: "",
  currentWorkingPlace: "",
  recruitmentDateForCurrentPlace: "",
  previousWorkingPlaces: "",
  haveSubordinates: false,
};

interface EditProfileModalProps {
  open: boolean;
  mode?: "edit" | "register";
  initialData?: Partial<EditProfileFormValues>;
  onClose: () => void;
  onSubmit: (values: EditProfileFormValues) => Promise<void> | void;
}

export default function EditProfileModal({
  open,
  mode = "edit",
  initialData,
  onClose,
  onSubmit,
}: EditProfileModalProps) {
  const defaultValues = mode === "register" ? REGISTRATION_VALUES : DEFAULT_VALUES;
  const [form, setForm] = useState<EditProfileFormValues>({
    ...defaultValues,
    ...initialData,
    notifications: {
      ...defaultValues.notifications,
      ...(initialData?.notifications ?? {}),
    },
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [quoteError, setQuoteError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const setField = <K extends keyof EditProfileFormValues>(
    key: K,
    value: EditProfileFormValues[K]
  ) => {
    if (typeof value === "string" && (value.includes("'") || value.includes('"'))) {
      setQuoteError(true);
    } else {
      setQuoteError(false);
    }

    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key as string]) return prev;
      const copy = { ...prev };
      delete copy[key as string];
      return copy;
    });
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    setForm((prev) => ({
      ...prev,
      profilePhoto: file,
      profilePhotoPreview: previewUrl,
    }));
    setErrors((prev) => {
      if (!prev.profilePhoto) return prev;
      const next = { ...prev };
      delete next.profilePhoto;
      return next;
    });
  };

  const handleSignatureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setField("signatureImage", e.target.files?.[0] ?? null);
  };

  const toggleNotif = (key: NotificationKey, channel: "sms" | "email") => {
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

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    const requiredKeys: (keyof EditProfileFormValues)[] = [
      "gender",
      "nameWithInitials",
      "nameRepresentedByInitials",
      "callingName",
      "nic",
      "epfNumber",
      "location",
      "designationType",
      "designation",
      "employeeType",
      "personalMobile",
      "officialMobile",
      "personalEmail",
      "officialEmail",
      "bankName",
      "bankAccountNumber",
      "bankBranch",
      "bankCode",
      "branchCode",
      "immediateSupervisor",
      "currentWorkingPlace",
      "previousWorkingPlaces",
    ];

    requiredKeys.forEach((k) => {
      const val = String(form[k] ?? "").trim();
      if (!val) {
        nextErrors[k] = "This field is required";
      }
    });

    if (mode === "register") {
      const registrationRequiredKeys: (keyof EditProfileFormValues)[] = [
        "username",
        "dateOfBirth",
        "permanentAddress",
        "distanceToWork",
        "password",
        "confirmPassword",
      ];

      registrationRequiredKeys.forEach((key) => {
        if (!String(form[key] ?? "").trim()) {
          nextErrors[key] = "This field is required";
        }
      });

      if (!form.profilePhoto) nextErrors.profilePhoto = "This field is required";
      if (!form.signatureImage) nextErrors.signatureImage = "This field is required";
      if (
        form.password &&
        form.confirmPassword &&
        form.password !== form.confirmPassword
      ) {
        nextErrors.confirmPassword = "Passwords do not match";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await onSubmit(form);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const reqMsg = (key: string) =>
    errors[key] ? (
      <p className="mt-1 text-[11px] italic text-red-600">{errors[key]}</p>
    ) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded border border-gray-300 bg-white shadow-2xl">
        {/* Maroon Modal Header */}
        <div className="flex items-center justify-between bg-[#7a161d] px-4 py-2.5 text-white">
          <h2 id="edit-profile-modal-title" className="text-sm font-medium">
            {mode === "register" ? "Register Employee" : "Edit Profile"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded p-0.5 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          id="edit-profile-form"
          onSubmit={handleFormSubmit}
          className="flex-1 space-y-5 overflow-y-auto bg-gray-100 p-4 text-xs text-gray-800"
        >
          <div className="rounded border border-gray-200 bg-white p-4 shadow-sm">
            <h1 className="mb-4 text-lg font-medium text-gray-900">
              Register Employee
            </h1>

            {/* 1. Personal Details */}
            <section className="mb-6 rounded border border-gray-200 p-4">
              <h3 className="mb-4 border-b border-gray-200 pb-2 text-sm font-medium text-gray-800">
                Personal Details
              </h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Username
                  </label>
                  <input
                    type="text"
                    value={form.username}
                    disabled={mode !== "register"}
                    onChange={(e) => setField("username", e.target.value)}
                    className="h-8 w-full rounded border border-gray-300 bg-white px-2.5 disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-500"
                  />
                  {reqMsg("username")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Gender
                  </label>
                  <select
                    value={form.gender}
                    onChange={(e) => setField("gender", e.target.value)}
                    className="h-8 w-full rounded border border-gray-300 bg-white px-2.5"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                  {reqMsg("gender")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Name with Initials
                  </label>
                  <input
                    type="text"
                    value={form.nameWithInitials}
                    onChange={(e) => setField("nameWithInitials", e.target.value)}
                    className="h-8 w-full rounded border border-gray-300 px-2.5"
                  />
                  {reqMsg("nameWithInitials")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Name Represented by Initials
                  </label>
                  <input
                    type="text"
                    value={form.nameRepresentedByInitials}
                    onChange={(e) =>
                      setField("nameRepresentedByInitials", e.target.value)
                    }
                    className="h-8 w-full rounded border border-gray-300 px-2.5"
                  />
                  {reqMsg("nameRepresentedByInitials")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Calling Name
                  </label>
                  <input
                    type="text"
                    value={form.callingName}
                    onChange={(e) => setField("callingName", e.target.value)}
                    className="h-8 w-full rounded border border-gray-300 px-2.5"
                  />
                  {reqMsg("callingName")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Profile Photo
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="w-full text-[11px] text-gray-600 file:mr-2 file:rounded file:border file:border-gray-300 file:bg-gray-100 file:px-2 file:py-1"
                    />
                    {reqMsg("profilePhoto")}
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden border border-gray-300 bg-white">
                      {form.profilePhotoPreview ? (
                        <img
                          src={form.profilePhotoPreview}
                          alt="Profile preview"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User className="h-7 w-7 text-gray-800" />
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Date of Birth
                  </label>
                  <input
                    type={mode === "register" ? "date" : "text"}
                    value={form.dateOfBirth}
                    disabled={mode !== "register"}
                    onChange={(e) => setField("dateOfBirth", e.target.value)}
                    className="h-8 w-full rounded border border-gray-300 bg-white px-2.5 disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-500"
                  />
                  {reqMsg("dateOfBirth")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    NIC
                  </label>
                  <input
                    type="text"
                    value={form.nic}
                    onChange={(e) => setField("nic", e.target.value)}
                    className="h-8 w-full rounded border border-gray-300 px-2.5"
                  />
                  {reqMsg("nic")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Permanent Address
                  </label>
                  <textarea
                    rows={2}
                    value={form.permanentAddress}
                    onChange={(e) =>
                      setField("permanentAddress", e.target.value)
                    }
                    className="w-full rounded border border-gray-300 p-2"
                  />
                  {reqMsg("permanentAddress")}
                </div>

                {mode === "register" && (
                  <>
                    <div>
                      <label className="mb-1 block font-medium text-gray-700">
                        Distance from Home to Work (km)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={form.distanceToWork}
                        onChange={(e) => setField("distanceToWork", e.target.value)}
                        className="h-8 w-full rounded border border-gray-300 px-2.5"
                      />
                      {reqMsg("distanceToWork")}
                    </div>

                    <div>
                      <label className="mb-1 block font-medium text-gray-700">
                        Signature Image
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleSignatureChange}
                        className="w-full text-[11px] text-gray-600 file:mr-2 file:rounded file:border file:border-gray-300 file:bg-gray-100 file:px-2 file:py-1"
                      />
                      {reqMsg("signatureImage")}
                    </div>

                    <div>
                      <label className="mb-1 block font-medium text-gray-700">
                        Password
                      </label>
                      <input
                        type="password"
                        autoComplete="new-password"
                        value={form.password}
                        onChange={(e) => setField("password", e.target.value)}
                        className="h-8 w-full rounded border border-gray-300 px-2.5"
                      />
                      {reqMsg("password")}
                    </div>

                    <div>
                      <label className="mb-1 block font-medium text-gray-700">
                        Confirm Password
                      </label>
                      <input
                        type="password"
                        autoComplete="new-password"
                        value={form.confirmPassword}
                        onChange={(e) => setField("confirmPassword", e.target.value)}
                        className="h-8 w-full rounded border border-gray-300 px-2.5"
                      />
                      {reqMsg("confirmPassword")}
                    </div>
                  </>
                )}
              </div>
            </section>

            {/* 2. Work station Details */}
            <section className="mb-6 rounded border border-gray-200 p-4">
              <h3 className="mb-4 border-b border-gray-200 pb-2 text-sm font-medium text-gray-800">
                Work station Details
              </h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Employee Provident Fund Number
                  </label>
                  <input
                    type="text"
                    value={form.epfNumber}
                    onChange={(e) => setField("epfNumber", e.target.value)}
                    className="h-8 w-full rounded border border-gray-300 px-2.5"
                  />
                  {reqMsg("epfNumber")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Location
                  </label>
                  <select
                    value={form.location}
                    onChange={(e) => setField("location", e.target.value)}
                    className="h-8 w-full rounded border border-gray-300 bg-white px-2.5"
                  >
                    <option value="AEE (Narammala)">AEE (Narammala)</option>
                    <option value="ECSC (Alawwa)">ECSC (Alawwa)</option>
                    <option value="AEE (Puttalam)">AEE (Puttalam)</option>
                  </select>
                  {reqMsg("location")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Designation Type
                  </label>
                  <select
                    value={form.designationType}
                    onChange={(e) =>
                      setField("designationType", e.target.value)
                    }
                    className="h-8 w-full rounded border border-gray-300 bg-white px-2.5"
                  >
                    <option value="Executive Grades">Executive Grades</option>
                    <option value="Clerical & Allied">Clerical & Allied</option>
                    <option value="Technical Grades">Technical Grades</option>
                  </select>
                  {reqMsg("designationType")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Designation
                  </label>
                  <select
                    value={form.designation}
                    onChange={(e) => setField("designation", e.target.value)}
                    className="h-8 w-full rounded border border-gray-300 bg-white px-2.5"
                  >
                    <option value="Electrical Engineer">
                      Electrical Engineer
                    </option>
                    <option value="Area Engineer">Area Engineer</option>
                  </select>
                  {reqMsg("designation")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Employee Type
                  </label>
                  <select
                    value={form.employeeType}
                    onChange={(e) => setField("employeeType", e.target.value)}
                    className="h-8 w-full rounded border border-gray-300 bg-white px-2.5"
                  >
                    <option value="Normal Employee">Normal Employee</option>
                    <option value="Contract">Contract</option>
                  </select>
                  {reqMsg("employeeType")}
                </div>
              </div>
            </section>

            {/* 3. Contact Details */}
            <section className="mb-6 rounded border border-gray-200 p-4">
              <h3 className="mb-4 border-b border-gray-200 pb-2 text-sm font-medium text-gray-800">
                Contact Details
              </h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Personal Mobile Number
                  </label>
                  <input
                    type="text"
                    value={form.personalMobile}
                    onChange={(e) =>
                      setField("personalMobile", e.target.value)
                    }
                    className="h-8 w-full rounded border border-gray-300 px-2.5"
                  />
                  {reqMsg("personalMobile")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Personal Land Number
                  </label>
                  <input
                    type="text"
                    value={form.personalLand}
                    onChange={(e) => setField("personalLand", e.target.value)}
                    className="h-8 w-full rounded border border-gray-300 px-2.5"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Official Mobile Number
                  </label>
                  <input
                    type="text"
                    value={form.officialMobile}
                    onChange={(e) =>
                      setField("officialMobile", e.target.value)
                    }
                    className="h-8 w-full rounded border border-gray-300 px-2.5"
                  />
                  {reqMsg("officialMobile")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Official Land Number
                  </label>
                  <input
                    type="text"
                    placeholder="Official Land"
                    value={form.officialLand}
                    onChange={(e) => setField("officialLand", e.target.value)}
                    className="h-8 w-full rounded border border-gray-300 px-2.5"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Personal Email
                  </label>
                  <input
                    type="email"
                    value={form.personalEmail}
                    onChange={(e) =>
                      setField("personalEmail", e.target.value)
                    }
                    className="h-8 w-full rounded border border-gray-300 px-2.5"
                  />
                  {reqMsg("personalEmail")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Official Email
                  </label>
                  <input
                    type="email"
                    value={form.officialEmail}
                    onChange={(e) =>
                      setField("officialEmail", e.target.value)
                    }
                    className="h-8 w-full rounded border border-gray-300 px-2.5"
                  />
                  {reqMsg("officialEmail")}
                </div>
              </div>
            </section>

            {/* 4. Bank Details */}
            <section className="mb-6 rounded border border-gray-200 p-4">
              <h3 className="mb-4 border-b border-gray-200 pb-2 text-sm font-medium text-gray-800">
                Bank Details
              </h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Bank Name
                  </label>
                  <input
                    type="text"
                    value={form.bankName}
                    onChange={(e) => setField("bankName", e.target.value)}
                    className="h-8 w-full rounded border border-gray-300 px-2.5"
                  />
                  {reqMsg("bankName")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Bank Account Number
                  </label>
                  <input
                    type="text"
                    value={form.bankAccountNumber}
                    onChange={(e) =>
                      setField("bankAccountNumber", e.target.value)
                    }
                    className="h-8 w-full rounded border border-gray-300 px-2.5"
                  />
                  {reqMsg("bankAccountNumber")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Bank Branch
                  </label>
                  <input
                    type="text"
                    value={form.bankBranch}
                    onChange={(e) => setField("bankBranch", e.target.value)}
                    className="h-8 w-full rounded border border-gray-300 px-2.5"
                  />
                  {reqMsg("bankBranch")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Bank Code
                  </label>
                  <input
                    type="text"
                    value={form.bankCode}
                    onChange={(e) => setField("bankCode", e.target.value)}
                    className="h-8 w-full rounded border border-gray-300 px-2.5"
                  />
                  {reqMsg("bankCode")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Branch Code
                  </label>
                  <input
                    type="text"
                    value={form.branchCode}
                    onChange={(e) => setField("branchCode", e.target.value)}
                    className="h-8 w-full rounded border border-gray-300 px-2.5"
                  />
                  {reqMsg("branchCode")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Scanned Copy of First Page in Passbook
                  </label>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) =>
                      setField("passbookCopy", e.target.files?.[0] ?? null)
                    }
                    className="w-full text-[11px] text-gray-600 file:mr-2 file:rounded file:border file:border-gray-300 file:bg-gray-100 file:px-2 file:py-1"
                  />
                </div>
              </div>
            </section>

            {/* 5. Official Details */}
            <section className="mb-6 rounded border border-gray-200 p-4">
              <h3 className="mb-4 border-b border-gray-200 pb-2 text-sm font-medium text-gray-800">
                Official Details
              </h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Immediate Supervisor
                  </label>
                  <select
                    value={form.immediateSupervisor}
                    onChange={(e) =>
                      setField("immediateSupervisor", e.target.value)
                    }
                    className="h-8 w-full rounded border border-gray-300 bg-white px-2.5"
                  >
                    <option value="41837-Amila">41837-Amila</option>
                    <option value="41825-Chamara">41825-Chamara</option>
                  </select>
                  {reqMsg("immediateSupervisor")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Permanent Recruitment Date for CEB
                  </label>
                  <input
                    type="text"
                    value={form.permanentRecruitmentDate}
                    disabled
                    className="h-8 w-full rounded border border-gray-200 bg-gray-100 px-2.5 text-gray-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Current Working Place
                  </label>
                  <input
                    type="text"
                    value={form.currentWorkingPlace}
                    onChange={(e) =>
                      setField("currentWorkingPlace", e.target.value)
                    }
                    className="h-8 w-full rounded border border-gray-300 px-2.5"
                  />
                  {reqMsg("currentWorkingPlace")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Recruitment Date for Current Working Place
                  </label>
                  <input
                    type="text"
                    value={form.recruitmentDateForCurrentPlace}
                    disabled
                    className="h-8 w-full rounded border border-gray-200 bg-gray-100 px-2.5 text-gray-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Previous Working Places
                  </label>
                  <textarea
                    rows={2}
                    value={form.previousWorkingPlaces}
                    onChange={(e) =>
                      setField("previousWorkingPlaces", e.target.value)
                    }
                    className="w-full rounded border border-gray-300 p-2"
                  />
                  {reqMsg("previousWorkingPlaces")}
                </div>

                <div>
                  <label className="mb-1 block font-medium text-red-600">
                    Have Subordinates ?
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setField("haveSubordinates", !form.haveSubordinates)
                    }
                    className={`inline-flex h-8 w-24 items-center justify-between rounded px-2 text-xs font-medium text-white transition ${
                      form.haveSubordinates ? "bg-[#007bff]" : "bg-gray-500"
                    }`}
                  >
                    <span>{form.haveSubordinates ? "Have" : "No"}</span>
                    <span className="h-6 w-3 rounded-xs bg-white" />
                  </button>
                  {reqMsg("haveSubordinates")}
                </div>
              </div>
            </section>

            {/* 6. Notification Details */}
            <section className="rounded border border-gray-200 p-4">
              <h3 className="mb-4 border-b border-gray-200 pb-2 text-sm font-medium text-gray-800">
                Notification Details
              </h3>

              <div className="max-w-3xl overflow-x-auto">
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
                    {NOTIFICATION_ITEMS.map((item) => {
                      const row = form.notifications[item.key];
                      return (
                        <tr key={item.key}>
                          <td className="border border-gray-200 px-3 py-2">
                            {item.label}
                          </td>
                          <td className="border border-gray-200 px-3 py-1.5">
                            <button
                              type="button"
                              onClick={() => toggleNotif(item.key, "sms")}
                              className={`inline-flex h-7 w-16 items-center justify-between overflow-hidden rounded text-[11px] font-medium text-white ${
                                row.sms ? "bg-[#28a745]" : "bg-[#7a161d]"
                              }`}
                            >
                              <span className="px-1.5">
                                {row.sms ? "Enable" : "Disable"}
                              </span>
                              <span className="h-full w-2.5 bg-white" />
                            </button>
                          </td>
                          <td className="border border-gray-200 px-3 py-1.5">
                            <button
                              type="button"
                              onClick={() => toggleNotif(item.key, "email")}
                              className={`inline-flex h-7 w-16 items-center justify-between overflow-hidden rounded text-[11px] font-medium text-white ${
                                row.email ? "bg-[#28a745]" : "bg-[#7a161d]"
                              }`}
                            >
                              <span className="px-1.5">
                                {row.email ? "Enable" : "Disable"}
                              </span>
                              <span className="h-full w-2.5 bg-white" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </form>

        {/* Bottom Footer Bar */}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-gray-200 bg-white px-4 py-2.5">
          <span
            className={`text-xs font-medium ${
              quoteError ? "underline text-red-700" : "text-red-600"
            }`}
          >
            Do not use &apos; or &quot; characters in the inputs
          </span>

          <button
            type="submit"
            form="edit-profile-form"
            disabled={submitting}
            className="h-8 rounded border border-[#28a745] bg-white px-4 text-xs font-medium text-[#28a745] hover:bg-emerald-50 disabled:opacity-50"
          >
            {submitting ? "Submitting..." : mode === "register" ? "Register" : "Submit"}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="h-8 rounded border border-[#dc3545] bg-white px-4 text-xs font-medium text-[#dc3545] hover:bg-red-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}