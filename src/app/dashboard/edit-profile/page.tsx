"use client";

import Navbar from "@/components/dashboard/Navbar";
import EditProfileModal, {
  EditProfileFormValues,
} from "@/components/dashboard/EditProfileModal";
import { useState } from "react";

export default function EditProfilePage() {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [profileValues, setProfileValues] =
    useState<Partial<EditProfileFormValues> | undefined>();

  const handleEditProfile = () => {
    setIsEditModalOpen(true);
  };

  const handleCloseEditProfile = () => {
    setIsEditModalOpen(false);
  };

  const handleSubmitEditProfile = (values: EditProfileFormValues) => {
    setProfileValues(values);
  };

  return (
    <div className="dashboard-shell">
      <Navbar />

      <main className="flex min-h-[calc(100vh-74px)] flex-col justify-between pt-2">
        <div className="space-y-3">
          <section className="rounded border border-gray-200 border-b-2 border-b-[#7a161d] bg-white shadow-sm">
            <header className="border-b border-gray-200 px-7 py-3">
              <h1 className="text-xl font-semibold text-gray-800">
                Edit my profile
              </h1>
            </header>

            <div className="flex flex-wrap items-center gap-3 px-7 py-2 pb-6">
              <select
                defaultValue=""
                aria-label="Profile category"
                className="h-10 w-full rounded border border-gray-200 bg-gray-50 px-3 text-base text-gray-600 focus:border-[#7a161d] focus:outline-none sm:w-[25%]"
              >
                <option value="">Nothing selected</option>
                <option value="Personal Details">Personal Details</option>
                <option value="Work Location">Work Location</option>
                <option value="Designation">Designation</option>
              </select>

              <input
                type="date"
                defaultValue="2026-12-01"
                aria-label="Start date"
                className="h-10 w-full min-w-[180px] rounded border border-gray-300 bg-gray-100 px-3 text-base text-gray-700 focus:border-[#7a161d] focus:bg-white focus:outline-none sm:w-[16.5%]"
              />
              <input
                type="date"
                defaultValue="2026-12-03"
                aria-label="End date"
                className="h-10 w-full min-w-[180px] rounded border border-gray-300 bg-gray-100 px-3 text-base text-gray-700 focus:border-[#7a161d] focus:bg-white focus:outline-none sm:w-[16.5%]"
              />

              <button
                type="button"
                className="h-10 w-full min-w-[180px] rounded border border-green-500 bg-white px-3 text-base text-green-600 transition hover:bg-green-50 focus:outline-none focus:ring-2 focus:ring-green-300 sm:w-[16.5%]"
              >
                View Profile
              </button>
              <button
                type="button"
                onClick={handleEditProfile}
                className="h-10 w-full min-w-[180px] rounded border border-sky-500 bg-white px-3 text-base text-sky-600 transition hover:bg-sky-50 focus:outline-none focus:ring-2 focus:ring-sky-300 sm:w-[16.5%]"
              >
                Edit Profile
              </button>
            </div>
          </section>

          <section className="overflow-x-auto rounded border border-gray-200 border-b-2 border-b-[#7a161d] bg-white px-4 py-4 shadow-sm sm:px-7">
            <table className="w-full min-w-[1000px] table-fixed border-collapse text-left text-base">
              <colgroup>
                <col className="w-[13.2%]" />
                <col className="w-[20.5%]" />
                <col className="w-[13.2%]" />
                <col className="w-[16.7%]" />
                <col className="w-[12.4%]" />
                <col className="w-[17.2%]" />
                <col className="w-[3.4%]" />
                <col className="w-[3.4%]" />
              </colgroup>
              <thead>
                <tr className="text-gray-900">
                  <th scope="col" className="border border-gray-300 px-3 py-3 font-semibold">
                    Reference
                  </th>
                  <th scope="col" className="border border-gray-300 px-3 py-3 font-semibold">
                    Request category
                  </th>
                  <th scope="col" className="border border-gray-300 px-3 py-3 font-semibold">
                    Requester
                  </th>
                  <th scope="col" className="border border-gray-300 px-3 py-3 font-semibold">
                    Requested on
                  </th>
                  <th scope="col" className="border border-gray-300 px-3 py-3 font-semibold">
                    Assign to
                  </th>
                  <th scope="col" className="border border-gray-300 px-3 py-3 font-semibold">
                    Current status
                  </th>
                  <th scope="col" aria-label="First action" className="border border-gray-300 px-2 py-3" />
                  <th scope="col" aria-label="Second action" className="border border-gray-300 px-2 py-3" />
                </tr>
              </thead>
              <tbody />
            </table>
          </section>
        </div>

        <footer className="bg-gray-200 px-4 py-3 text-center text-base font-semibold text-[#7a161d]">
          Powered by Sri Lanka Telecom
        </footer>
      </main>

      <EditProfileModal
        key={isEditModalOpen ? "profile-edit-open" : "profile-edit-closed"}
        open={isEditModalOpen}
        initialData={profileValues}
        onClose={handleCloseEditProfile}
        onSubmit={handleSubmitEditProfile}
      />
    </div>
  );
}
