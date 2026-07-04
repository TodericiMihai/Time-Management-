"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { WorkloadTask } from "@/types/workload";
import TaskStatusBadge from "@/components/time-tracking/TaskStatusBadge";
import TaskPriorityBadge from "@/components/time-tracking/TaskPriorityBadge";

interface WorkloadTasksTableProps {
  tasks: WorkloadTask[];
}

/**
 * Format date for display
 */
function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString();
}

/**
 * WorkloadTasksTable Component
 *
 * Displays a table of tasks with their distributed hours for the selected period
 */
export default function WorkloadTasksTable({ tasks }: WorkloadTasksTableProps) {
  const t = useTranslations("workload.tasksList");
  const tTable = useTranslations("timeTracking.table");
  const [searchQuery, setSearchQuery] = useState("");

  // Filter tasks by search query
  const filteredTasks = tasks.filter((task) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      task.taskName.toLowerCase().includes(query) ||
      task.projectName.toLowerCase().includes(query) ||
      task.projectId.toLowerCase().includes(query)
    );
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-700">{t("title")}</h3>
          <p className="text-sm text-gray-500">{t("forPeriod")}</p>
        </div>
        {/* Search Input */}
        <div className="form-control">
          <input
            type="text"
            placeholder={t("searchPlaceholder")}
            className="input input-bordered input-sm w-64"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-base-100 dark:bg-gray-700 rounded-lg shadow-md dark:border dark:border-base-300 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>{tTable("task")}</th>
                <th>{tTable("project")}</th>
                <th>{tTable("status")}</th>
                <th>{tTable("priority")}</th>
                <th>{tTable("startDate")}</th>
                <th>{tTable("dueDate")}</th>
                <th>{tTable("hours")}</th>
                <th>{t("distributedHours")}</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12">
                    <div className="flex flex-col items-center justify-center space-y-3">
                      <svg
                        className="w-12 h-12 text-gray-400 dark:text-gray-500"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                        />
                      </svg>
                      <div>
                        <h3 className="text-sm font-medium text-gray-800 dark:text-gray-200">
                          {searchQuery ? tTable("noMatchingTasks") : tTable("noTasks")}
                        </h3>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task) => (
                  <tr key={task.id} className="hover">
                    <td>
                      <div className="font-medium text-gray-900 dark:text-gray-100">
                        {task.taskName}
                      </div>
                    </td>
                    <td>
                      <div className="text-sm">
                        <div className="font-medium text-gray-700 dark:text-gray-300">
                          {task.projectName}
                        </div>
                        <div className="text-gray-500">{task.projectId}</div>
                      </div>
                    </td>
                    <td>
                      <TaskStatusBadge status={task.status} size="sm" />
                    </td>
                    <td>
                      <TaskPriorityBadge priority={task.priority} size="sm" />
                    </td>
                    <td>
                      <div className="text-sm text-gray-700 dark:text-gray-300">
                        {formatDate(task.startDate)}
                      </div>
                    </td>
                    <td>
                      <div className="text-sm text-gray-700 dark:text-gray-300">
                        {formatDate(task.endDate)}
                      </div>
                    </td>
                    <td>
                      <div className="font-medium text-gray-800 dark:text-gray-200">
                        {task.estimatedHours.toFixed(1)}h
                      </div>
                    </td>
                    <td>
                      <div className="text-primary font-semibold">
                        {task.distributedHoursInPeriod.toFixed(1)}h
                      </div>
                      <div className="text-xs text-gray-500">
                        {task.overlapDays} {task.overlapDays === 1 ? "day" : "days"}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
