"use client";

import { useState, useRef, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { TaskSummary, TaskPriority, TaskStatus } from "@/types/time-tracking";
import TaskStatusBadge from "./TaskStatusBadge";
import TaskStatusChangeButton from "./TaskStatusDropdown";
import TaskPriorityBadge from "./TaskPriorityBadge";

// Sort types
export type SortField = 'taskName' | 'projectName' | 'startDate' | 'endDate' | 'priority' | 'status' | null;
export type SortDirection = 'asc' | 'desc';

interface TasksTableProps {
  tasks: TaskSummary[];
  onTaskClick: (task: TaskSummary) => void;
  onArchiveClick: (taskId: number) => void;
  onLogTimeClick: (taskId: number) => void;
  onEditClick?: (task: TaskSummary) => void;
  showUserColumn?: boolean;
  showActions?: boolean;
  sortField?: SortField;
  sortDirection?: SortDirection;
  onSortChange?: (field: SortField, direction: SortDirection) => void;
  showSortToggle?: boolean;
  userId?: number;
  onStatusChange?: () => void;
}

/**
 * Get color class for progress percentage
 */
function getProgressColor(percent: number): string {
  if (percent >= 100) return "badge-error";
  if (percent >= 80) return "badge-warning";
  if (percent >= 50) return "badge-info";
  return "badge-success";
}

/**
 * Check if task status is Completed (handles both string and numeric values)
 */
function isTaskCompleted(status: TaskStatus | number | string): boolean {
  return status === 'Completed' || status === 2 || String(status) === '2';
}

/**
 * Calculate days until due date (negative = overdue)
 */
function getDaysUntilDue(endDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(endDate);
  due.setHours(0, 0, 0, 0);
  const diffTime = due.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Get row highlight class based on due date urgency
 */
function getRowHighlightClass(task: TaskSummary): string {
  // Don't highlight completed or archived tasks
  if (isTaskCompleted(task.status) || task.isArchived) return '';

  const daysUntilDue = getDaysUntilDue(task.endDate);

  if (daysUntilDue < 0) return 'bg-error/10'; // Overdue
  if (daysUntilDue <= 3) return 'bg-warning/10'; // Due soon
  return '';
}

/**
 * Get due date text style
 */
function getDueDateClass(task: TaskSummary): string {
  if (isTaskCompleted(task.status) || task.isArchived) {
    return 'text-base-content/50';
  }

  const daysUntilDue = getDaysUntilDue(task.endDate);

  if (daysUntilDue < 0) return 'text-error font-medium';
  if (daysUntilDue <= 3) return 'text-warning font-medium';
  return 'text-base-content';
}

/**
 * Get due date relative label
 */
function getDueDateLabel(daysUntilDue: number, t: ReturnType<typeof useTranslations>): string {
  if (daysUntilDue < 0) {
    const days = Math.abs(daysUntilDue);
    return days === 1 ? t('overdueBy_one') : t('overdueBy', { days });
  }
  if (daysUntilDue === 0) return t('dueToday');
  if (daysUntilDue === 1) return t('dueTomorrow');
  return t('dueInDays', { days: daysUntilDue });
}

// Status order for sorting (lower = higher priority in list)
const statusOrder: Record<TaskStatus, number> = {
  ToDo: 1,       // Highest priority - work not started
  InProgress: 2, // Medium - currently working
  Completed: 3,  // Lowest - already done
};

// Priority order for sorting
const priorityOrder: Record<TaskPriority, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

/**
 * Get status order value (handles both string and numeric status values)
 */
function getStatusOrder(status: TaskStatus | number | string): number {
  if (status === 'ToDo' || status === 0 || String(status) === '0') return 1;
  if (status === 'InProgress' || status === 1 || String(status) === '1') return 2;
  if (status === 'Completed' || status === 2 || String(status) === '2') return 3;
  return 3; // Default to lowest priority
}

/**
 * Get priority order value (handles both string and numeric priority values)
 * Higher value = more urgent (Critical=4, High=3, Medium=2, Low=1)
 */
function getPriorityOrder(priority: TaskPriority | number | string): number {
  if (priority === 'Critical' || priority === 3 || String(priority) === '3') return 4;
  if (priority === 'High' || priority === 2 || String(priority) === '2') return 3;
  if (priority === 'Medium' || priority === 1 || String(priority) === '1') return 2;
  if (priority === 'Low' || priority === 0 || String(priority) === '0') return 1;
  return 1; // Default to lowest priority
}

/**
 * Sort tasks by the specified field and direction
 */
function sortTasks(tasks: TaskSummary[], field: SortField, direction: SortDirection): TaskSummary[] {
  if (!field) return tasks;

  const multiplier = direction === 'asc' ? 1 : -1;

  return [...tasks].sort((a, b) => {
    switch (field) {
      case 'taskName':
        return multiplier * a.taskName.localeCompare(b.taskName);
      case 'projectName':
        return multiplier * a.projectName.localeCompare(b.projectName);
      case 'startDate':
        return multiplier * (new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
      case 'endDate':
        return multiplier * (new Date(a.endDate).getTime() - new Date(b.endDate).getTime());
      case 'priority':
        return multiplier * (priorityOrder[a.priority] - priorityOrder[b.priority]);
      case 'status':
        return multiplier * (getStatusOrder(a.status) - getStatusOrder(b.status));
      default:
        return 0;
    }
  });
}

/**
 * Get urgency tier for a task (lower = more urgent)
 * Tier 1: Overdue non-completed tasks
 * Tier 2: Due soon (0-3 days) non-completed tasks
 * Tier 3: Normal non-completed tasks (due in 4+ days)
 * Tier 4: Completed tasks
 */
function getUrgencyTier(task: TaskSummary): number {
  if (isTaskCompleted(task.status)) return 4;

  const daysUntilDue = getDaysUntilDue(task.endDate);

  if (daysUntilDue < 0) return 1;  // Overdue
  if (daysUntilDue <= 3) return 2; // Due soon
  return 3;                         // Normal
}

/**
 * Smart urgency-based sorting
 * Prioritizes tasks that need immediate attention:
 *
 * 1. Overdue non-completed tasks (by priority desc, then oldest overdue first)
 * 2. Due soon (0-3 days) non-completed tasks (by priority desc, then due date asc)
 * 3. Normal non-completed tasks (by due date asc, then priority desc)
 * 4. Completed tasks (by due date desc - most recent first)
 */
function sortTasksMultiLevel(tasks: TaskSummary[]): TaskSummary[] {
  return [...tasks].sort((a, b) => {
    const tierA = getUrgencyTier(a);
    const tierB = getUrgencyTier(b);

    // First, sort by urgency tier
    if (tierA !== tierB) return tierA - tierB;

    // Within the same tier, apply tier-specific sorting
    switch (tierA) {
      case 1: // Overdue: priority first, then oldest overdue first
        const priorityCompareOverdue = getPriorityOrder(b.priority) - getPriorityOrder(a.priority);
        if (priorityCompareOverdue !== 0) return priorityCompareOverdue;
        return new Date(a.endDate).getTime() - new Date(b.endDate).getTime();

      case 2: // Due soon: priority first, then earliest due date
        const priorityCompareDueSoon = getPriorityOrder(b.priority) - getPriorityOrder(a.priority);
        if (priorityCompareDueSoon !== 0) return priorityCompareDueSoon;
        return new Date(a.endDate).getTime() - new Date(b.endDate).getTime();

      case 3: // Normal: due date first, then priority
        const dateCompare = new Date(a.endDate).getTime() - new Date(b.endDate).getTime();
        if (dateCompare !== 0) return dateCompare;
        return getPriorityOrder(b.priority) - getPriorityOrder(a.priority);

      case 4: // Completed: most recently due first
        return new Date(b.endDate).getTime() - new Date(a.endDate).getTime();

      default:
        return 0;
    }
  });
}

/**
 * SortableHeader Component - Renders a clickable column header with sort indicator
 */
function SortableHeader({
  label,
  field,
  currentField,
  direction,
  onSort,
  showSortToggle,
}: {
  label: string;
  field: SortField;
  currentField: SortField;
  direction: SortDirection;
  onSort: (field: SortField) => void;
  showSortToggle: boolean;
}) {
  if (!showSortToggle) {
    return <th>{label}</th>;
  }

  const isActive = currentField === field;

  return (
    <th>
      <button
        onClick={() => onSort(field)}
        className="flex items-center gap-1 hover:text-primary transition-colors group"
      >
        {label}
        <svg
          className={`w-4 h-4 transition-colors ${isActive ? 'text-primary' : 'text-base-content/30 group-hover:text-base-content/50'}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          {isActive && direction === 'asc' ? (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
          ) : isActive && direction === 'desc' ? (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4M8 15l4 4 4-4" />
          )}
        </svg>
      </button>
    </th>
  );
}

/**
 * TasksTable Component
 *
 * Displays a table of tasks with progress tracking, hours, and action buttons.
 * Follows the existing table pattern from RequestsTable.
 */
export default function TasksTable({
  tasks,
  onTaskClick,
  onArchiveClick,
  onLogTimeClick,
  onEditClick,
  showUserColumn = false,
  showActions = true,
  sortField = null,
  sortDirection = 'asc',
  onSortChange,
  showSortToggle = false,
  userId,
  onStatusChange,
}: TasksTableProps) {
  const t = useTranslations('timeTracking.table');

  // Handle sort column click
  const handleSortClick = (field: SortField) => {
    if (!onSortChange) return;

    if (sortField === field) {
      // Toggle direction if same field
      onSortChange(field, sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // New field, default to ascending
      onSortChange(field, 'asc');
    }
  };
  const [confirmingArchiveId, setConfirmingArchiveId] = useState<number | null>(null);
  const [popoverPosition, setPopoverPosition] = useState<{ top: number; left: number } | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close popover when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setConfirmingArchiveId(null);
        setPopoverPosition(null);
      }
    }

    if (confirmingArchiveId !== null) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [confirmingArchiveId]);

  const handleArchiveButtonClick = (taskId: number, buttonElement: HTMLButtonElement) => {
    const rect = buttonElement.getBoundingClientRect();
    // Position popover above the button, aligned to the right
    setPopoverPosition({
      top: rect.top - 8, // 8px gap above button
      left: rect.right - 220, // Align right edge (220px is min-width of popover)
    });
    setConfirmingArchiveId(taskId);
  };

  const handleConfirmArchive = (taskId: number) => {
    setConfirmingArchiveId(null);
    setPopoverPosition(null);
    onArchiveClick(taskId);
  };

  const handleCancelArchive = () => {
    setConfirmingArchiveId(null);
    setPopoverPosition(null);
  };

  // Apply sorting: use multi-level sort by default, or single-field sort if a specific field is selected
  const displayTasks = sortField ? sortTasks(tasks, sortField, sortDirection) : sortTasksMultiLevel(tasks);

  return (
    <div className="overflow-x-auto">
      <table className="table w-full">
        <thead>
          <tr>
            <SortableHeader
              label={t('task')}
              field="taskName"
              currentField={sortField}
              direction={sortDirection}
              onSort={handleSortClick}
              showSortToggle={showSortToggle}
            />
            {showUserColumn && <th>{t('user')}</th>}
            <SortableHeader
              label={t('project')}
              field="projectName"
              currentField={sortField}
              direction={sortDirection}
              onSort={handleSortClick}
              showSortToggle={showSortToggle}
            />
            <th>{t('status')}</th>
            <SortableHeader
              label={t('priority')}
              field="priority"
              currentField={sortField}
              direction={sortDirection}
              onSort={handleSortClick}
              showSortToggle={showSortToggle}
            />
            <SortableHeader
              label={t('startDate')}
              field="startDate"
              currentField={sortField}
              direction={sortDirection}
              onSort={handleSortClick}
              showSortToggle={showSortToggle}
            />
            <SortableHeader
              label={t('dueDate')}
              field="endDate"
              currentField={sortField}
              direction={sortDirection}
              onSort={handleSortClick}
              showSortToggle={showSortToggle}
            />
            <th>{t('progress')}</th>
            <th className="min-w-[140px]">{t('hours')}</th>
            {showActions && <th>{t('actions')}</th>}
          </tr>
        </thead>
        <tbody>
          {displayTasks.length === 0 ? (
            <tr>
              <td
                colSpan={
                  (showUserColumn ? 1 : 0) +
                  (showActions ? 1 : 0) +
                  8
                }
                className="text-center py-12"
              >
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
                    <h3 className="text-sm font-medium text-gray-800 dark:text-gray-200">{t('noTasks')}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      {t('getStarted')}
                    </p>
                  </div>
                </div>
              </td>
            </tr>
          ) : (
            displayTasks.map((task) => {
              const progressPercent = task.percentComplete;
              const isHoursExceeded = task.actualHours > task.estimatedHours;
              const daysUntilDue = getDaysUntilDue(task.endDate);

              return (
                <tr key={task.id} className={`hover ${getRowHighlightClass(task)}`}>
                  <td>
                    <button
                      onClick={() => onTaskClick(task)}
                      className="text-left hover:underline font-medium text-primary"
                    >
                      {task.taskName}
                    </button>
                  </td>
                  {showUserColumn && (
                    <td>
                      <div className="text-sm font-medium">{task.userName}</div>
                    </td>
                  )}
                  <td>
                    <div className="text-sm text-gray-700 dark:text-gray-300">{task.projectName}</div>
                  </td>
                  <td>
                    <div className="flex items-center gap-1">
                      <div className="w-20">
                        <TaskStatusBadge status={task.status} size="sm" />
                      </div>
                      {userId && onStatusChange && (
                        <TaskStatusChangeButton
                          taskId={task.id}
                          currentStatus={task.status}
                          isArchived={task.isArchived}
                          isOwner={task.userId === userId}
                          userId={userId}
                          onStatusChange={onStatusChange}
                        />
                      )}
                    </div>
                  </td>
                  <td>
                    <TaskPriorityBadge priority={task.priority} size="sm" />
                  </td>
                  {/* Start Date */}
                  <td>
                    <div className="text-sm text-gray-700 dark:text-gray-300">
                      {new Date(task.startDate).toLocaleDateString()}
                    </div>
                  </td>
                  {/* Due Date */}
                  <td>
                    <div className={getDueDateClass(task)}>
                      <div>{new Date(task.endDate).toLocaleDateString()}</div>
                      {task.status !== 'Completed' && !task.isArchived && (
                        <div className="text-xs">
                          {getDueDateLabel(daysUntilDue, t)}
                        </div>
                      )}
                    </div>
                  </td>
                  <td>
                    <span className={`badge badge-sm ${getProgressColor(progressPercent)}`}>
                      {progressPercent.toFixed(0)}%
                    </span>
                  </td>
                  <td className="min-w-[140px]">
                    <div>
                      <div className="font-semibold text-gray-800 dark:text-gray-200">
                        {task.actualHours.toFixed(1)}h
                        <span className="text-gray-600 dark:text-gray-400 font-normal">
                          {" "}
                          / {task.estimatedHours.toFixed(1)}h
                        </span>
                      </div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">
                        {isHoursExceeded ? (
                          <span className="text-error">{t('hoursExceeded')}</span>
                        ) : (
                          `${task.hoursRemaining.toFixed(1)}h ${t('remaining')}`
                        )}
                      </div>
                    </div>
                  </td>
                  {showActions && (
                    <td>
                      <div className="flex gap-1">
                        <button
                          onClick={() => onLogTimeClick(task.id)}
                          className="btn btn-primary btn-sm gap-1"
                          title={t('logTimeTitle')}
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          {t('logTime')}
                        </button>
                        {onEditClick && (
                          String(task.status) === 'Completed' || String(task.status) === '2' ? (
                            <div className="btn btn-sm btn-ghost invisible">
                              <svg className="w-4 h-4" viewBox="0 0 24 24" />
                            </div>
                          ) : (
                            <button
                              onClick={() => onEditClick(task)}
                              className="btn btn-sm btn-ghost"
                              title={t('editTitle')}
                            >
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                />
                              </svg>
                            </button>
                          )
                        )}
                        <button
                          onClick={(e) => handleArchiveButtonClick(task.id, e.currentTarget)}
                          className={`btn btn-sm ${task.isArchived ? 'btn-success' : 'btn-ghost'}`}
                          title={task.isArchived ? t('unarchiveTitle') : t('archiveTitle')}
                        >
                          {task.isArchived ? (
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4l2 2 4-4"
                              />
                            </svg>
                          ) : (
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                              />
                            </svg>
                          )}
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      {/* Fixed position popover - renders outside table overflow */}
      {confirmingArchiveId !== null && popoverPosition && (() => {
        const task = displayTasks.find(t => t.id === confirmingArchiveId);
        if (!task) return null;
        return (
          <div
            ref={popoverRef}
            className="fixed z-[9999] bg-base-100 border border-base-300 rounded-lg shadow-lg p-3 min-w-[220px]"
            style={{
              top: popoverPosition.top,
              left: popoverPosition.left,
              transform: 'translateY(-100%)',
            }}
          >
            <p className="text-sm font-medium mb-3">
              {task.isArchived ? t('unarchiveConfirmMessage') : t('archiveConfirmMessage')}
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={handleCancelArchive}
                className="btn btn-ghost btn-sm"
              >
                {t('no')}
              </button>
              <button
                onClick={() => handleConfirmArchive(task.id)}
                className="btn btn-sm btn-primary"
              >
                {t('yes')}
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
