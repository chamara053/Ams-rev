"use client";

import { useState } from "react";
import Navbar from "@/components/dashboard/Navbar";
import MyTasksFilter from "@/components/dashboard/MyTasksFilter";
import PendingTasksTable from "@/components/dashboard/PendingTasksTable";
import ErrorAlertModal from "@/components/dashboard/ErrorAlertModal";
import {
  EMPLOYEE_OPTIONS,
  MY_TASK_CATEGORY_OPTIONS,
  MyTaskFiltersState,
  TASK_STATUS_OPTIONS,
} from "@/types/my-tasks";
import { PendingTaskItem } from "@/types/pending-tasks";

export default function MyTasksPage() {
  const [filters, setFilters] = useState<MyTaskFiltersState>({
    employeeIds: [],
    categoryIds: [],
    startDate: "2026/11/01",
    endDate: "2026/11/24",
    statusIds: [],
  });

  const [tasks, setTasks] = useState<PendingTaskItem[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorModalOpen, setErrorModalOpen] = useState(false);

  const handleViewTasks = async () => {
    if (filters.categoryIds.length === 0) {
      setErrorModalOpen(true);
      return;
    }

    setLoading(true);
    setHasSearched(true);

    try {
      // Connect your API call here using `filters`
      // const res = await axios.post("/api/my-tasks", filters);
      // setTasks(res.data.items);
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-shell">
      <Navbar />

      <div className="relative flex min-h-[calc(100vh-68px)] flex-col justify-between p-4">
        <div className="relative z-10">
          <MyTasksFilter
            filters={filters}
            onChangeFilters={setFilters}
            onViewTasks={handleViewTasks}
            employeeOptions={EMPLOYEE_OPTIONS}
            categoryOptions={MY_TASK_CATEGORY_OPTIONS}
            statusOptions={TASK_STATUS_OPTIONS}
            loading={loading}
          />

          <PendingTasksTable tasks={tasks} hasSearched={hasSearched} />
        </div>

        <footer className="relative z-10 pt-8 text-center text-xs text-gray-700">
          Powered by <span className="font-semibold">Sri Lanka Telecom</span>
        </footer>
      </div>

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