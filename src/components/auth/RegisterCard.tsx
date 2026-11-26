"use client";

import Image from "next/image";
import Link from "next/link";
import { ChangeEvent, FormEvent, useState } from "react";
import { registerUser } from "@/api/authApi";
import type { RegisterRequest, RegisterResponse } from "@/types/auth.types";

const emptyForm: RegisterRequest = {
  username: "",
  gender: "Male",
  nameWithInitials: "",
  representedName: "",
  callingName: "",
  profilePhoto: "",
  dateOfBirth: "",
  nic: "",
  permanentAddress: "",
  distanceToWork: "",
  signatureImage: "",
  password: "",
  confirmPassword: "",
};

export default function RegisterCard() {
  const [form, setForm] = useState<RegisterRequest>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<RegisterResponse | null>(null);

  function updateField(field: keyof RegisterRequest, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  }

  function updateFile(field: "profilePhoto" | "signatureImage", event: ChangeEvent<HTMLInputElement>) {
    updateField(field, event.target.files?.[0]?.name ?? "");
  }

  function validate() {
    const nextErrors: Record<string, string> = {};
    const requiredFields: Array<keyof RegisterRequest> = [
      "username",
      "nameWithInitials",
      "representedName",
      "callingName",
      "dateOfBirth",
      "nic",
      "permanentAddress",
      "distanceToWork",
    ];

    requiredFields.forEach((field) => {
      if (!form[field].trim()) nextErrors[field] = "This field is required";
    });
    if (!form.profilePhoto) nextErrors.profilePhoto = "Profile photo is required";
    if (!form.signatureImage) nextErrors.signatureImage = "Required for Executives";
    if (!form.password) nextErrors.password = "This field is required";
    if (!form.confirmPassword) nextErrors.confirmPassword = "This field is required";
    if (form.password && form.confirmPassword && form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult(null);
    if (!validate()) return;

    setIsLoading(true);
    try {
      setResult(await registerUser(form));
    } finally {
      setIsLoading(false);
    }
  }

  const fieldClass =
    "h-11 w-full rounded-none border border-gray-300 bg-white px-3 text-[14px] text-gray-700 outline-none placeholder:text-gray-400 focus:border-[#6B0F1A] focus:ring-1 focus:ring-[#6B0F1A]";

  function requiredError(field: keyof RegisterRequest) {
    return errors[field] ? (
      <span className="mt-1 block text-[11px] italic text-red-600">{errors[field]}</span>
    ) : null;
  }

  return (
    <section className="mx-auto w-full max-w-[1320px] rounded-sm bg-white/95 px-6 py-6 text-[#26354d] shadow-xl">
      <h1 className="mb-5 border-b border-[#6B0F1A]/20 pb-2 text-[27px] font-bold text-[#26354d]">
        Register Employee
      </h1>

      <form onSubmit={handleSubmit} noValidate>
        <fieldset className="border border-gray-300 px-8 py-7">
          <legend className="px-2 text-[18px] font-bold">Personal Details</legend>

          {result?.success && (
            <div role="status" className="mb-5 border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-700">
              {result.message}
            </div>
          )}

          <div className="grid gap-x-6 gap-y-7 md:grid-cols-3">
            <div>
              <label className="mb-2 block text-[14px] font-bold" htmlFor="username">Username</label>
              <input id="username" className={fieldClass} placeholder="Username" value={form.username} onChange={(event) => updateField("username", event.target.value)} />
              {requiredError("username")}
            </div>
            <div>
              <label className="mb-2 block text-[14px] font-bold" htmlFor="gender">Gender</label>
              <select id="gender" className={fieldClass} value={form.gender} onChange={(event) => updateField("gender", event.target.value)}>
                <option>Male</option>
                <option>Female</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block text-[14px] font-bold" htmlFor="nameWithInitials">Name with Initials</label>
              <input id="nameWithInitials" className={fieldClass} placeholder="Name with Initials" value={form.nameWithInitials} onChange={(event) => updateField("nameWithInitials", event.target.value)} />
              {requiredError("nameWithInitials")}
            </div>
            <div>
              <label className="mb-2 block text-[14px] font-bold" htmlFor="representedName">Name Represented by Initials</label>
              <input id="representedName" className={fieldClass} placeholder="Name Represented by Initials" value={form.representedName} onChange={(event) => updateField("representedName", event.target.value)} />
              {requiredError("representedName")}
            </div>
            <div>
              <label className="mb-2 block text-[14px] font-bold" htmlFor="callingName">Calling Name</label>
              <input id="callingName" className={fieldClass} placeholder="Calling Name" value={form.callingName} onChange={(event) => updateField("callingName", event.target.value)} />
              {requiredError("callingName")}
            </div>
            <div>
              <label className="mb-2 block text-[14px] font-bold" htmlFor="profilePhoto">Profile Photo</label>
              <input id="profilePhoto" type="file" accept="image/*" className="h-11 w-full text-sm file:mr-2 file:h-11 file:border file:border-gray-300 file:bg-gray-100 file:px-3" onChange={(event) => updateFile("profilePhoto", event)} />
              {requiredError("profilePhoto")}
            </div>
            <div>
              <label className="mb-2 block text-[14px] font-bold" htmlFor="dateOfBirth">Date of Birth</label>
              <input id="dateOfBirth" type="date" className={fieldClass} value={form.dateOfBirth} onChange={(event) => updateField("dateOfBirth", event.target.value)} />
              {requiredError("dateOfBirth")}
            </div>
            <div>
              <label className="mb-2 block text-[14px] font-bold" htmlFor="nic">NIC</label>
              <input id="nic" className={fieldClass} placeholder="NIC" value={form.nic} onChange={(event) => updateField("nic", event.target.value)} />
              {requiredError("nic")}
            </div>
            <div>
              <label className="mb-2 block text-[14px] font-bold" htmlFor="permanentAddress">Permanent Address</label>
              <textarea id="permanentAddress" className="min-h-[44px] w-full resize-y border border-gray-300 px-3 py-2 text-[14px] text-gray-700 outline-none focus:border-[#6B0F1A]" placeholder="Permanent Address" value={form.permanentAddress} onChange={(event) => updateField("permanentAddress", event.target.value)} />
              {requiredError("permanentAddress")}
            </div>
            <div>
              <label className="mb-2 block text-[14px] font-bold" htmlFor="distanceToWork">Distance from Home to Work (km)</label>
              <input id="distanceToWork" type="number" min="0" step="0.1" className={fieldClass} placeholder="Distance from Home to Work" value={form.distanceToWork} onChange={(event) => updateField("distanceToWork", event.target.value)} />
              {requiredError("distanceToWork")}
            </div>
            <div>
              <label className="mb-2 block text-[14px] font-bold" htmlFor="signatureImage">Signature Image</label>
              <input id="signatureImage" type="file" accept="image/*" className="h-11 w-full text-sm file:mr-2 file:h-11 file:border file:border-gray-300 file:bg-gray-100 file:px-3" onChange={(event) => updateFile("signatureImage", event)} />
              {requiredError("signatureImage")}
            </div>
            <div>
              <label className="mb-2 block text-[14px] font-bold" htmlFor="password">Password</label>
              <input id="password" type="password" autoComplete="new-password" className={fieldClass} placeholder="Password" value={form.password} onChange={(event) => updateField("password", event.target.value)} />
              {requiredError("password")}
            </div>
            <div>
              <label className="mb-2 block text-[14px] font-bold" htmlFor="confirmPassword">Confirm Password</label>
              <input id="confirmPassword" type="password" autoComplete="new-password" className={fieldClass} placeholder="Confirm Password" value={form.confirmPassword} onChange={(event) => updateField("confirmPassword", event.target.value)} />
              {requiredError("confirmPassword")}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-end gap-3">
            <Link href="/login" className="flex h-11 items-center justify-center rounded border border-[#6B0F1A] px-5 font-bold text-[#6B0F1A] hover:bg-red-50">
              Back to Login
            </Link>
            <button type="submit" disabled={isLoading} className="h-11 rounded bg-[#6B0F1A] px-7 font-bold text-[#FACC15] disabled:cursor-not-allowed disabled:opacity-60">
              {isLoading ? "REGISTERING..." : "REGISTER"}
            </button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}
