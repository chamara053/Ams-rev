"use client";

import Link from "next/link";
import { useState } from "react";
import { registerUser } from "@/api/authApi";
import EditProfileModal, {
  EditProfileFormValues,
} from "@/components/dashboard/EditProfileModal";
import type { RegisterRequest, RegisterResponse } from "@/types/auth.types";

export default function RegisterCard() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [result, setResult] = useState<RegisterResponse | null>(null);

  async function handleRegister(values: EditProfileFormValues) {
    const request: RegisterRequest = {
      username: values.username,
      gender: values.gender,
      nameWithInitials: values.nameWithInitials,
      representedName: values.nameRepresentedByInitials,
      callingName: values.callingName,
      profilePhoto: values.profilePhoto?.name ?? "",
      dateOfBirth: values.dateOfBirth,
      nic: values.nic,
      permanentAddress: values.permanentAddress,
      distanceToWork: values.distanceToWork,
      signatureImage: values.signatureImage?.name ?? "",
      password: values.password,
      confirmPassword: values.confirmPassword,
    };

    setResult(await registerUser(request));
  }

  return (
    <section className="mx-auto w-full max-w-[1320px] rounded-sm bg-white/95 px-6 py-6 text-[#26354d] shadow-xl">
      <h1 className="mb-5 border-b border-[#6B0F1A]/20 pb-2 text-[27px] font-bold text-[#26354d]">
        Register Employee
      </h1>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link
          href="/login"
          className="flex h-11 items-center justify-center rounded border border-[#6B0F1A] px-5 font-bold text-[#6B0F1A] hover:bg-red-50"
        >
          Back to Login
        </Link>
        <button
          type="button"
          onClick={() => {
            setResult(null);
            setIsModalOpen(true);
          }}
          className="h-11 rounded bg-[#6B0F1A] px-7 font-bold text-[#FACC15]"
        >
          REGISTER
        </button>
      </div>

      {result && (
        <p
          role="status"
          className={`mt-4 border px-4 py-3 text-sm ${
            result.success
              ? "border-green-300 bg-green-50 text-green-700"
              : "border-red-300 bg-red-50 text-red-700"
          }`}
        >
          {result.message}
        </p>
      )}

      {isModalOpen && (
        <EditProfileModal
          open={isModalOpen}
          mode="register"
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleRegister}
        />
      )}
    </section>
  );
}
