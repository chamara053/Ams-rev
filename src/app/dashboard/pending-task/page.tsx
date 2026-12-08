"use client";

import { useState } from "react";
import Navbar from "@/components/dashboard/Navbar";
import PendingTasksFilter from "@/components/dashboard/PendingTasksFilter";
import PendingTasksTable from "@/components/dashboard/PendingTasksTable";
import ErrorAlertModal from "@/components/dashboard/ErrorAlertModal";
import {
  MOCK_PENDING_TASKS,
  PendingTaskItem,
  REQUEST_CATEGORY_OPTIONS,
} from "@/types/pending-tasks";

const DEFAULT_SELECTED_IDS = REQUEST_CATEGORY_OPTIONS.filter(
  (item) => item.group === "Bulk Approval"
).map((item) => item.id);

export default function PendingTasksPage() {
  const [selectedIds, setSelectedIds] = useState<string[]>(DEFAULT_SELECTED_IDS);
  const [tasks, setTasks] = useState<PendingTaskItem[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorModalOpen, setErrorModalOpen] = useState(false);

  const handleViewTasks = async () => {
    if (selectedIds.length === 0) {
      setErrorModalOpen(true);
      return;
    }

    setLoading(true);
    setHasSearched(true);

    try {
      // Replace with your real API call when ready:
      // const res = await axios.post("/api/pending-tasks", { categories: selectedIds });
      // setTasks(res.data);

      const selectedLabels = new Set(
        REQUEST_CATEGORY_OPTIONS.filter((opt) => selectedIds.includes(opt.id)).map(
          (opt) => opt.label.toLowerCase()
        )
      );

      const matched = MOCK_PENDING_TASKS.filter((t) =>
        selectedLabels.has(t.requestCategory.toLowerCase())
      );

      setTasks(matched);
    } finally {
      setLoading(false);
    }
  };

  const handleBulkApproval = () => {
    // Handle bulk approval action for selected tasks
    console.log("Bulk approval triggered for:", selectedIds);
  };

  return (
    <div className="dashboard-shell">
      <Navbar />
      <main className="relative flex min-h-[calc(100vh-68px)] flex-col justify-between p-4">
        <div className="relative z-10">
          <PendingTasksFilter
            selectedIds={selectedIds}
            onChangeSelectedIds={setSelectedIds}
            onViewTasks={handleViewTasks}
            onBulkApproval={handleBulkApproval}
            loading={loading}
            canBulkApprove={tasks.length > 0}
          />

          <PendingTasksTable
            tasks={tasks}
            totalEntries={tasks.length}
            hasSearched={hasSearched}
          />
        </div>

        <footer className="relative z-10 pt-8 text-center text-xs text-gray-700">
          Powered by <span className="font-semibold">Sri Lanka Telecom</span>
        </footer>
      </main>

      <ErrorAlertModal
        open={errorModalOpen}
        title="Error"
        message={
          "No request type is selected. Please select at least one.\nThank you."
        }
        onClose={() => setErrorModalOpen(false)}
      />
    </div>
  );
}