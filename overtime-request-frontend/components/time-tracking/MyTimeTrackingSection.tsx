"use client";

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { TimeTrackingStats, TaskSummary } from "@/types/time-tracking";
import { TimeTrackerOverview, TimeTrackerHoursSummary } from "./TimeTrackerStatsCards";
import TasksTable, { SortField, SortDirection } from "./TasksTable";

interface MyTimeTrackingSectionProps {
  userId: number;
  stats: TimeTrackingStats;
  tasks: TaskSummary[];
  // Pagination props
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  // Filter props
  showArchived: boolean;
  projectFilter: string;
  searchQuery: string;
  // Event handlers
  onPageChange: (page: number) => void;
  onArchivedToggle: (show: boolean) => void;
  onProjectFilterChange: (projectId: string) => void;
  onSearchChange: (query: string) => void;
  onCreateTask: () => void;
  onTaskClick: (task: TaskSummary) => void;
  onArchiveClick: (taskId: number) => void;
  onLogTimeClick: (taskId: number) => void;
  onEditClick?: (task: TaskSummary) => void;
  onStatusChange?: () => void;
}

/**
 * MyTimeTrackingSection Component
 *
 * Displays a PM's personal time tracking overview including:
 * - Personal statistics (today, week, month)
 * - Personal tasks with filters
 * - Create task action
 *
 * This component follows the Single Responsibility Principle by focusing
 * solely on displaying and managing the PM's personal time tracking data.
 */
export default function MyTimeTrackingSection({
  userId,
  stats,
  tasks,
  currentPage,
  totalPages,
  totalCount,
  pageSize,
  showArchived,
  projectFilter,
  searchQuery,
  onPageChange,
  onArchivedToggle,
  onProjectFilterChange,
  onSearchChange,
  onCreateTask,
  onTaskClick,
  onArchiveClick,
  onLogTimeClick,
  onEditClick,
  onStatusChange,
}: MyTimeTrackingSectionProps) {
  const t = useTranslations('timeTracking.mySection');
  const [sortField, setSortField] = useState<SortField>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  // Filter tasks based on search query
  const filteredTasks = tasks.filter((task) => {
    const matchesSearch =
      searchQuery === "" ||
      task.taskName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.projectId.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* User Icon */}
          <div className="p-3 bg-primary/10 rounded-lg">
            <svg
              className="w-6 h-6 text-primary"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
          </div>

          {/* Title and Description */}
          <div>
            <h2 className="text-2xl font-bold text-gray-800">{t('title')}</h2>
            <p className="text-sm text-gray-500">
              {t('description')}
            </p>
          </div>
        </div>

        {/* Create Task Button */}
        <button
          onClick={onCreateTask}
          className="btn btn-primary gap-2"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
          {t('createTask')}
        </button>
      </div>

      {/* Time Tracking Overview */}
      <TimeTrackerOverview stats={stats} />

      {/* Tasks Section */}
      <div className="bg-base-100 rounded-lg shadow-md p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-6">{t('myTasks')}</h3>

        {/* Filters */}
        <div className="flex gap-4 mb-6">
          <div className="form-control flex-1">
            <input
              type="text"
              placeholder={t('searchPlaceholder')}
              className="input input-bordered w-full"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
          <div className="form-control">
            <label className="label cursor-pointer gap-2">
              <span className="label-text">{t('showArchived')}</span>
              <input
                type="checkbox"
                className="toggle toggle-primary"
                checked={showArchived}
                onChange={(e) => {
                  onArchivedToggle(e.target.checked);
                }}
              />
            </label>
          </div>
        </div>

        {/* Tasks Table */}
        <TasksTable
          tasks={filteredTasks}
          onTaskClick={onTaskClick}
          onArchiveClick={onArchiveClick}
          onLogTimeClick={onLogTimeClick}
          onEditClick={onEditClick}
          sortField={sortField}
          sortDirection={sortDirection}
          onSortChange={(field, direction) => {
            setSortField(field);
            setSortDirection(direction);
          }}
          showSortToggle={true}
          userId={userId}
          onStatusChange={onStatusChange}
        />

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-6">
            <div className="text-sm text-gray-600">
              {t('pagination', {
                from: tasks.length > 0 ? (currentPage - 1) * pageSize + 1 : 0,
                to: Math.min(currentPage * pageSize, totalCount),
                total: totalCount
              })}
            </div>
            <div className="join">
              <button
                className="join-item btn btn-sm"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
              >
                «
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => {
                  // Show first page, last page, current page, and adjacent pages
                  if (
                    page === 1 ||
                    page === totalPages ||
                    (page >= currentPage - 1 && page <= currentPage + 1)
                  ) {
                    return (
                      <button
                        key={page}
                        className={`join-item btn btn-sm ${
                          page === currentPage ? "btn-active" : ""
                        }`}
                        onClick={() => onPageChange(page)}
                      >
                        {page}
                      </button>
                    );
                  } else if (
                    page === currentPage - 2 ||
                    page === currentPage + 2
                  ) {
                    return (
                      <span
                        key={page}
                        className="join-item btn btn-sm btn-disabled"
                      >
                        ...
                      </span>
                    );
                  }
                  return null;
                }
              )}
              <button
                className="join-item btn btn-sm"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                »
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Hours Summary and Project Breakdown */}
      <TimeTrackerHoursSummary stats={stats} />
    </div>
  );
}
