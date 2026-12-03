"use client";

import { FormEvent, useState } from "react";
import Navbar from "@/components/dashboard/Navbar";

export default function ChangePasswordPage() {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (newPassword !== confirmPassword) {
      setStatusMessage("New password and confirmation do not match.");
      return;
    }

    setStatusMessage(
      "Password changes are not connected to an account service yet."
    );
  }

  return (
    <div className="dashboard-shell">
      <Navbar />

      <main className="flex min-h-[calc(100vh-68px)] flex-col justify-between">
        <form
          onSubmit={handleSubmit}
          className="flex flex-wrap items-end gap-[10px] px-[6px] pt-5"
        >
          <div className="w-full min-w-[220px] sm:w-[16%]">
            <label
              htmlFor="old-password"
              className="mb-2 block text-base text-gray-800"
            >
              Old password
            </label>
            <input
              id="old-password"
              type="password"
              autoComplete="current-password"
              value={oldPassword}
              onChange={(event) => setOldPassword(event.target.value)}
              className="h-10 w-full border border-gray-300 bg-white px-2 text-base focus:border-[#7a161d] focus:outline-none"
              required
            />
          </div>

          <div className="w-full min-w-[220px] sm:w-[16%]">
            <label
              htmlFor="new-password"
              className="mb-2 block text-base text-gray-800"
            >
              New password
            </label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="h-10 w-full border border-gray-300 bg-white px-2 text-base focus:border-[#7a161d] focus:outline-none"
              required
            />
          </div>

          <div className="w-full min-w-[260px] sm:w-[24.3%]">
            <label
              htmlFor="confirm-password"
              className="mb-2 block text-base text-gray-800"
            >
              Confirm new password
            </label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="h-10 w-full border border-gray-300 bg-white px-2 text-base focus:border-[#7a161d] focus:outline-none"
              required
            />
          </div>

          <button
            type="submit"
            disabled={!oldPassword || !newPassword || !confirmPassword}
            className="h-10 w-full min-w-[220px] rounded-sm bg-[#7a161d] px-4 text-base font-semibold text-white transition hover:bg-[#641117] disabled:cursor-not-allowed disabled:bg-[#b9b9b9] disabled:hover:bg-[#b9b9b9] sm:w-[16%]"
          >
            Change
          </button>

          {statusMessage && (
            <p role="status" className="w-full text-sm text-[#7a161d]">
              {statusMessage}
            </p>
          )}
        </form>

        <footer className="bg-gray-200 px-4 py-3 text-center text-base font-semibold text-[#7a161d]">
          Powered by Sri Lanka Telecom
        </footer>
      </main>
    </div>
  );
}
