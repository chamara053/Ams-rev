"use client";

import React, { useState } from "react";
import Navbar from "@/components/dashboard/Navbar";
import UsersTable from "@/components/dashboard/UsersTable";
import AddUserModal from "@/components/dashboard/AddUserModal";
import { SystemUserItem } from "@/types/user-configuration";

const SAMPLE_USERS: SystemUserItem[] = [
  {
    id: "1",
    username: "051971",
    callingName: "Dakshitha",
    designation: "Consumer Coordinator",
    workLocation: "AEE (Narammala)",
    employeeType: "Normal",
  },
  {
    id: "2",
    username: "10022",
    callingName: "Thakshila",
    designation: "Lady Security Officers",
    workLocation: "AEE (Narammala)",
    employeeType: "Normal",
  },
  {
    id: "3",
    username: "10043",
    callingName: "Shasani",
    designation: "Lady Security Officers",
    workLocation: "AEE (Narammala)",
    employeeType: "Normal",
  },
  {
    id: "4",
    username: "10048",
    callingName: "Malisha",
    designation: "Lady Security Officers",
    workLocation: "ECSC (Alawwa)",
    employeeType: "Normal",
  },
  {
    id: "5",
    username: "10050",
    callingName: "Thathsarani",
    designation: "Training Employees",
    workLocation: "AEE (Narammala)",
    employeeType: "Normal",
  },
  {
    id: "6",
    username: "10051",
    callingName: "Wasana",
    designation: "Training Employees",
    workLocation: "AEE (Narammala)",
    employeeType: "Normal",
  },
  {
    id: "7",
    username: "10053",
    callingName: "Tinasha",
    designation: "Training Employees",
    workLocation: "AEE (Narammala)",
    employeeType: "Normal",
  },
  {
    id: "8",
    username: "10056",
    callingName: "Devindi",
    designation: "Training Employees",
    workLocation: "AEE (Narammala)",
    employeeType: "Normal",
  },
  {
    id: "9",
    username: "10057",
    callingName: "Dewindi",
    designation: "Training Employees",
    workLocation: "AEE (Narammala)",
    employeeType: "Normal",
  },
  {
    id: "10",
    username: "10058",
    callingName: "Geethika",
    designation: "Training Employees",
    workLocation: "AEE (Narammala)",
    employeeType: "Normal",
  },
];

export default function UserConfigurationPage() {
  const [activeTab, setActiveTab] = useState<"view" | "add">("view");
  const [users, setUsers] = useState<SystemUserItem[]>([]);
  const [hasViewed, setHasViewed] = useState(false);
  const [editingUser, setEditingUser] = useState<SystemUserItem | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const handleViewUsers = async () => {
    setActiveTab("view");
    setHasViewed(true);
    setEditingUser(null);
    setEditError(null);
    // Replace with your API call when ready:
    // const res = await axios.get("/api/users");
    // setUsers(res.data);
    setUsers(SAMPLE_USERS);
  };

  const handleOpenAddModal = () => {
    setActiveTab("add");
    setEditingUser(null);
    setEditError(null);
    setIsAddModalOpen(true);
  };

  const handleCloseAddModal = () => {
    setIsAddModalOpen(false);
    setActiveTab("view");
  };

  const handleStartEdit = (user: SystemUserItem) => {
    setEditError(null);
    setEditingUser({ ...user });
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    if (!editingUser.username.trim() || !editingUser.callingName.trim()) {
      setEditError("Username and Calling name are required.");
      return;
    }

    setUsers((currentUsers) =>
      currentUsers.map((user) =>
        user.id === editingUser.id
          ? {
              ...editingUser,
              username: editingUser.username.trim(),
              callingName: editingUser.callingName.trim(),
              designation: editingUser.designation.trim(),
              workLocation: editingUser.workLocation.trim(),
              employeeType: editingUser.employeeType.trim(),
            }
          : user
      )
    );
    setEditingUser(null);
    setEditError(null);
  };

  const handleDeleteUser = (targetUser: SystemUserItem) => {
    setUsers((currentUsers) =>
      currentUsers.filter((user) => user.id !== targetUser.id)
    );
    if (editingUser?.id === targetUser.id) {
      setEditingUser(null);
    }
  };

  return (
    <div className="dashboard-shell">
      <Navbar />

      <div className="relative flex min-h-[calc(100vh-68px)] flex-col justify-between p-4">
        <div className="relative z-10">
          {/* Action Tabs Bar */}
          <div className="rounded border border-gray-200 bg-white px-4 py-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleViewUsers}
                className={`h-8 w-44 rounded border text-xs font-medium transition ${
                  activeTab === "view" && hasViewed
                    ? "border-2 border-red-400 bg-white text-red-500"
                    : "border-red-300 bg-white text-red-500 hover:bg-red-50"
                }`}
              >
                View Users
              </button>

              <button
                type="button"
                onClick={handleOpenAddModal}
                className={`h-8 w-44 rounded border text-xs font-medium transition ${
                  activeTab === "add"
                    ? "border-2 border-emerald-500 bg-emerald-50/40 text-emerald-700"
                    : "border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50"
                }`}
              >
                Add User
              </button>
            </div>
          </div>

          {/* View Users Table & Inline Edit Form */}
          <UsersTable
            users={users}
            hasViewed={hasViewed}
            onEditUser={handleStartEdit}
            onDeleteUser={handleDeleteUser}
          />

          {editingUser && (
            <form
              onSubmit={handleSaveUser}
              className="mt-3 rounded border border-red-200 bg-white p-4 shadow-sm"
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-800">
                  Edit User: {editingUser.username}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setEditingUser(null);
                    setEditError(null);
                  }}
                  className="text-xs text-gray-500 hover:text-gray-800"
                >
                  Cancel
                </button>
              </div>

              {editError && (
                <div className="mb-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {editError}
                </div>
              )}

              <div className="grid gap-3 md:grid-cols-5">
                <label className="text-xs text-gray-700">
                  Username
                  <input
                    value={editingUser.username}
                    onChange={(event) =>
                      setEditingUser({
                        ...editingUser,
                        username: event.target.value,
                      })
                    }
                    className="mt-1 h-8 w-full rounded border border-gray-300 px-2 text-xs"
                  />
                </label>

                <label className="text-xs text-gray-700">
                  Calling name
                  <input
                    value={editingUser.callingName}
                    onChange={(event) =>
                      setEditingUser({
                        ...editingUser,
                        callingName: event.target.value,
                      })
                    }
                    className="mt-1 h-8 w-full rounded border border-gray-300 px-2 text-xs"
                  />
                </label>

                <label className="text-xs text-gray-700">
                  Designation
                  <input
                    value={editingUser.designation}
                    onChange={(event) =>
                      setEditingUser({
                        ...editingUser,
                        designation: event.target.value,
                      })
                    }
                    className="mt-1 h-8 w-full rounded border border-gray-300 px-2 text-xs"
                  />
                </label>

                <label className="text-xs text-gray-700">
                  Work location
                  <input
                    value={editingUser.workLocation}
                    onChange={(event) =>
                      setEditingUser({
                        ...editingUser,
                        workLocation: event.target.value,
                      })
                    }
                    className="mt-1 h-8 w-full rounded border border-gray-300 px-2 text-xs"
                  />
                </label>

                <label className="text-xs text-gray-700">
                  Employee type
                  <input
                    value={editingUser.employeeType}
                    onChange={(event) =>
                      setEditingUser({
                        ...editingUser,
                        employeeType: event.target.value,
                      })
                    }
                    className="mt-1 h-8 w-full rounded border border-gray-300 px-2 text-xs"
                  />
                </label>
              </div>

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingUser(null);
                    setEditError(null);
                  }}
                  className="rounded border border-gray-300 px-4 py-2 text-xs text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-[#7a161d] px-4 py-2 text-xs font-medium text-white hover:bg-[#9e1b24]"
                >
                  Save Changes
                </button>
              </div>
            </form>
          )}
        </div>

        <footer className="relative z-10 pt-8 text-center text-xs text-gray-700">
          Powered by <span className="font-semibold">Sri Lanka Telecom</span>
        </footer>
      </div>

      <AddUserModal
        isOpen={isAddModalOpen}
        onClose={handleCloseAddModal}
        onSubmitSuccess={() => {
          setActiveTab("view");
          if (hasViewed) {
            handleViewUsers();
          }
        }}
      />
    </div>
  );
}