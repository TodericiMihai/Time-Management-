"use client";

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { TaskSummary, TimeTrackingStats } from "@/types/time-tracking";
import TeamTasksTable, { SortField, SortDirection } from "./TeamTasksTable";
import ProjectOverviewCard from "./ProjectOverviewCard";
import EmployeeProjectsModal from "./EmployeeProjectsModal";

interface ProjectOption {
  projectCode: string;
  projectDescription: string;
}

interface TeamTimeTrackingSectionProps {
  managerId: number;
  tasks: TaskSummary[];
  // Pagination props
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  // Filter props
  showArchived: boolean;
  projectFilter: string;
  employeeFilter: string;
  searchQuery: string;
  // Backend-computed project statistics (independent of pagination)
  projectStats?: TimeTrackingStats | null;
  // Project options for filter dropdown
  projectOptions?: ProjectOption[];
  // Event handlers
  onPageChange: (page: number) => void;
  onArchivedToggle: (show: boolean) => void;
  onProjectFilterChange: (projectId: string) => void;
  onEmployeeFilterChange: (userId: string) => void;
  onSearchChange: (query: string) => void;
  onTaskClick: (task: TaskSummary) => void;
  onArchiveClick: (taskId: number) => void;
  onLogTimeClick: (taskId: number) => void;
  onEditClick?: (task: TaskSummary) => void;
}

/**
 * TeamTimeTrackingSection Component
 *
 * Displays team time tracking overview for a PM including:
 * - Team aggregated statistics (today, week, month)
 * - Team members' tasks with filters
 * - Employee filter to view specific team member's tasks
 *
 * This component follows the Single Responsibility Principle by focusing
 * solely on displaying and managing the team's time tracking data.
 */
export default function TeamTimeTrackingSection({
  managerId,
  tasks,
  currentPage,
  totalPages,
  totalCount,
  pageSize,
  showArchived,
  projectFilter,
  employeeFilter,
  searchQuery,
  projectStats: backendStats,
  projectOptions = [],
  onPageChange,
  onArchivedToggle,
  onProjectFilterChange,
  onEmployeeFilterChange,
  onSearchChange,
  onTaskClick,
  onArchiveClick,
  onLogTimeClick,
  onEditClick,
}: TeamTimeTrackingSectionProps) {
  const t = useTranslations('timeTracking.teamSection');
  const [sortField, setSortField] = useState<SortField>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [showEmployeeProjects, setShowEmployeeProjects] = useState(false);

  // Derive team members from backend stats (not from paginated tasks)
  const teamMembers = useMemo(() => {
    if (backendStats?.teamMembers) {
      return backendStats.teamMembers
        .map(m => ({ id: m.userId, name: m.userName }))
        .sort((a, b) => a.name.localeCompare(b.name));
    }
    return [];
  }, [backendStats]);

  // Card variant: 'project' when a project is selected, 'employee' when only an
  // employee is selected (case 3). Determines header copy + last tile.
  const cardVariant: 'project' | 'employee' = projectFilter
    ? 'project'
    : 'employee';

  // Transform backend stats into ProjectOverviewCard format
  const cardStats = useMemo(() => {
    if (!backendStats) return null;

    const totalEstimated = backendStats.totalEstimatedHours;
    const totalActual = backendStats.totalActualHours;
    const progressPercent = totalEstimated > 0 ? (totalActual / totalEstimated) * 100 : 0;

    let healthStatus: 'on_track' | 'at_risk' | 'over_budget' = 'on_track';
    if (totalActual > totalEstimated) {
      healthStatus = 'over_budget';
    } else if (progressPercent > 80 && totalActual < totalEstimated * 0.6) {
      healthStatus = 'at_risk';
    }

    let headerName: string;
    let headerSubtitle: string;
    if (cardVariant === 'project') {
      const selectedProject = projectOptions.find(p => p.projectCode === projectFilter);
      headerName = selectedProject?.projectDescription || projectFilter;
      headerSubtitle = projectFilter;
    } else {
      const selectedEmployee = backendStats.teamMembers?.find(
        m => m.userId.toString() === employeeFilter
      );
      headerName = selectedEmployee?.userName || '';
      headerSubtitle = '';
    }

    return {
      projectId: headerSubtitle,
      projectName: headerName,
      totalTasks: backendStats.totalTasks,
      activeTasks: backendStats.activeTasks,
      archivedTasks: backendStats.archivedTasks,
      totalEstimatedHours: totalEstimated,
      totalActualHours: totalActual,
      activeEstimatedHours: backendStats.activeEstimatedHours,
      activeActualHours: backendStats.activeActualHours,
      archivedEstimatedHours: backendStats.archivedEstimatedHours,
      archivedActualHours: backendStats.archivedActualHours,
      progressPercent: Math.min(progressPercent, 100),
      healthStatus,
      teamMemberCount: backendStats.teamMemberCount,
      projectCount: backendStats.totalProjects,
    };
  }, [backendStats, projectFilter, employeeFilter, projectOptions, cardVariant]);

  // Search is applied server-side (so it works across pages, not just the current page).
  // The `searchQuery` prop drives the input value; the parent debounces and re-fetches.
  const filteredTasks = tasks;

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex items-center gap-3">
        {/* Team Icon */}
        <div className="p-3 bg-secondary/10 rounded-lg">
          <svg
            className="w-6 h-6 text-secondary"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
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


      {/* Tasks Section */}
      <div className="bg-base-100 rounded-lg shadow-md p-6">
        <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-6">{t('teamTasks')}</h3>

        {/* Filters */}
        <div className="flex gap-4 mb-6 flex-wrap">
          {/* Project Filter */}
          <div className="form-control w-64">
            <select
              className="select select-bordered w-full"
              value={projectFilter}
              onChange={(e) => {
                onProjectFilterChange(e.target.value);
                onPageChange(1);
              }}
            >
              <option value="">{t('allProjects')}</option>
              {projectOptions.map((project) => (
                <option key={project.projectCode} value={project.projectCode}>
                  {project.projectCode} - {project.projectDescription}
                </option>
              ))}
            </select>
          </div>

          {/* Employee Filter */}
          <div className="form-control w-48">
            <select
              className="select select-bordered w-full"
              value={employeeFilter}
              onChange={(e) => {
                onEmployeeFilterChange(e.target.value);
                onPageChange(1);
              }}
            >
              <option value="">{t('allEmployees')}</option>
              {teamMembers.map((member) => (
                <option key={member.id} value={member.id.toString()}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>

          {/* Search */}
          <div className="form-control flex-1 min-w-[200px]">
            <input
              type="text"
              placeholder={t('searchPlaceholder')}
              className="input input-bordered w-full"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>

          {/* Show Archived Toggle */}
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

        {/* Empty State - Show when neither a project nor an employee is selected */}
        {!projectFilter && !employeeFilter && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="p-4 bg-secondary/10 rounded-full mb-4">
              <svg
                className="w-12 h-12 text-secondary"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                />
              </svg>
            </div>
            <h4 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-2">
              {t('selectFilterPrompt')}
            </h4>
            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md">
              {t('selectFilterDescription')}
            </p>
          </div>
        )}

        {/* Overview Card - Show when a project OR an employee is selected */}
        {(projectFilter || employeeFilter) && cardStats && (
          <div className="mb-6">
            <ProjectOverviewCard
              stats={cardStats}
              variant={cardVariant}
              onViewProjects={
                cardVariant === 'employee'
                  ? () => setShowEmployeeProjects(true)
                  : undefined
              }
            />
          </div>
        )}

        <EmployeeProjectsModal
          isOpen={showEmployeeProjects}
          employeeName={cardStats?.projectName ?? ''}
          projects={backendStats?.projectBreakdown ?? []}
          onClose={() => setShowEmployeeProjects(false)}
        />

        {/* Tasks Table - Show when a project OR an employee is selected */}
        {(projectFilter || employeeFilter) && (
          <TeamTasksTable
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
          />
        )}

        {/* Pagination Controls */}
        {(projectFilter || employeeFilter) && totalPages > 1 && (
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
    </div>
  );
}
