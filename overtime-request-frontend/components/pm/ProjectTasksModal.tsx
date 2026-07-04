"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Project } from "@/types/project";
import { TaskSummary, PagedResult } from "@/types/time-tracking";
import { getProjectTasks } from "@/lib/api/time-tracking";
import TaskStatusBadge from "@/components/time-tracking/TaskStatusBadge";
import TaskPriorityBadge from "@/components/time-tracking/TaskPriorityBadge";
import TaskTimeEntriesModal from "@/components/time-tracking/TaskTimeEntriesModal";

interface ProjectTasksModalProps {
  isOpen: boolean;
  project: Project | null;
  currentUserId: number;
  onClose: () => void;
  userRole?: "PM" | "GM" | "Admin";
}

export default function ProjectTasksModal({
  isOpen,
  project,
  currentUserId,
  onClose,
  userRole,
}: ProjectTasksModalProps) {
  const t = useTranslations("pm.projectTasksModal");
  const tCommon = useTranslations("common");

  const [tasks, setTasks] = useState<TaskSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 10;

  const [selectedTask, setSelectedTask] = useState<TaskSummary | null>(null);

  useEffect(() => {
    if (isOpen && project) {
      loadTasks();
    }
  }, [isOpen, project, currentPage, showArchived]);

  useEffect(() => {
    if (isOpen && project) {
      setCurrentPage(1);
    }
  }, [isOpen, project]);

  const loadTasks = async () => {
    if (!project) return;

    setIsLoading(true);
    setError(null);

    try {
      const result = await getProjectTasks(project.projectCode, currentUserId, {
        pageNumber: currentPage,
        pageSize,
        isArchived: showArchived ? undefined : false,
      });

      setTasks(result.data);
      setTotalPages(result.pagination.totalPages);
      setTotalCount(result.pagination.totalCount);
    } catch (err) {
      console.error("Failed to load project tasks:", err);
      setError(t("errors.failedToLoad"));
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const getProgress = (estimated: number, actual: number) => {
    if (estimated <= 0) return 0;
    return Math.min((actual / estimated) * 100, 100);
  };

  const filteredTasks = tasks.filter((task) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      task.taskName.toLowerCase().includes(query) ||
      task.userName.toLowerCase().includes(query)
    );
  });

  const handleClose = () => {
    setTasks([]);
    setSearchQuery("");
    setShowArchived(false);
    setCurrentPage(1);
    setError(null);
    onClose();
  };

  if (!isOpen || !project) return null;

  // Calculate summary stats
  const activeTasks = tasks.filter((t) => !t.isArchived).length;
  const archivedTasks = tasks.filter((t) => t.isArchived).length;
  const totalEstimated = tasks.reduce((sum, t) => sum + t.estimatedHours, 0);
  const totalActual = tasks.reduce((sum, t) => sum + t.actualHours, 0);

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true">
      <div className="modal-box max-w-5xl max-h-[90vh]">
        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <h3 className="font-bold text-2xl">{t("title")}</h3>
            <p className="text-gray-500 mt-1">
              {project.projectCode} - {project.projectDescription}
            </p>
            {project.projectManagerName && (
              <p className="text-sm text-gray-400 mt-1">
                {t("manager")}: {project.projectManagerName}
              </p>
            )}
          </div>
          <button
            onClick={handleClose}
            className="btn btn-sm btn-circle btn-ghost"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="stat bg-base-200 rounded-lg p-3">
            <div className="stat-title text-xs">{t("stats.totalTasks")}</div>
            <div className="stat-value text-xl">{totalCount}</div>
          </div>
          <div className="stat bg-base-200 rounded-lg p-3">
            <div className="stat-title text-xs">{t("stats.active")}</div>
            <div className="stat-value text-xl text-success">{activeTasks}</div>
          </div>
          <div className="stat bg-base-200 rounded-lg p-3">
            <div className="stat-title text-xs">{t("stats.estimatedHours")}</div>
            <div className="stat-value text-xl">{totalEstimated.toFixed(1)}</div>
          </div>
          <div className="stat bg-base-200 rounded-lg p-3">
            <div className="stat-title text-xs">{t("stats.actualHours")}</div>
            <div className="stat-value text-xl">{totalActual.toFixed(1)}</div>
          </div>
        </div>

        {error && (
          <div className="alert alert-error mb-4">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="stroke-current shrink-0 h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {/* Search and Filters */}
        <div className="flex gap-4 mb-4">
          <div className="form-control flex-1">
            <input
              type="text"
              placeholder={t("searchPlaceholder")}
              className="input input-bordered input-sm w-full"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              className="toggle toggle-sm toggle-primary"
              checked={showArchived}
              onChange={(e) => {
                setShowArchived(e.target.checked);
                setCurrentPage(1);
              }}
            />
            <span className="label-text text-sm">{t("showArchived")}</span>
          </label>
        </div>

        {/* Tasks Table */}
        <div className="overflow-x-auto bg-base-200 rounded-lg">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <span className="loading loading-spinner loading-lg text-primary"></span>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="text-center py-12">
              <svg
                className="w-16 h-16 mx-auto text-gray-300 mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
              <p className="text-gray-500">{t("noTasks")}</p>
            </div>
          ) : (
            <table className="table table-zebra w-full">
              <thead>
                <tr>
                  <th>{t("table.taskName")}</th>
                  <th>{t("table.assignedTo")}</th>
                  <th>{t("table.taskStatus")}</th>
                  <th>{t("table.priority")}</th>
                  <th>{t("table.duration")}</th>
                  <th>{t("table.hours")}</th>
                  <th>{t("table.progress")}</th>
                  <th>{t("table.archiveStatus")}</th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map((task) => {
                  const progress = getProgress(task.estimatedHours, task.actualHours);
                  const isOverBudget = task.actualHours > task.estimatedHours;

                  return (
                    <tr
                      key={task.id}
                      className="cursor-pointer hover:!bg-base-300"
                      onClick={() => setSelectedTask(task)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedTask(task);
                        }
                      }}
                    >
                      <td>
                        <div className="font-medium">{task.taskName}</div>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="avatar placeholder">
                            <div className="bg-neutral text-neutral-content rounded-full w-6">
                              <span className="text-xs">
                                {task.userName.charAt(0)}
                              </span>
                            </div>
                          </div>
                          <span className="text-sm">{task.userName}</span>
                        </div>
                      </td>
                      <td>
                        <TaskStatusBadge status={task.status} size="sm" />
                      </td>
                      <td>
                        <TaskPriorityBadge priority={task.priority} size="sm" />
                      </td>
                      <td className="text-sm">
                        {formatDate(task.startDate)} - {formatDate(task.endDate)}
                      </td>
                      <td className="text-sm">
                        <span className={isOverBudget ? "text-error" : ""}>
                          {task.actualHours.toFixed(1)}
                        </span>
                        <span className="text-gray-400">
                          {" "}
                          / {task.estimatedHours.toFixed(1)}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <progress
                            className={`progress w-20 ${
                              isOverBudget
                                ? "progress-error"
                                : progress >= 100
                                ? "progress-success"
                                : "progress-primary"
                            }`}
                            value={progress}
                            max="100"
                          ></progress>
                          <span className="text-xs">
                            {Math.round(progress)}%
                          </span>
                        </div>
                      </td>
                      <td>
                        {task.isArchived ? (
                          <span className="badge badge-ghost badge-sm">
                            {t("table.archived")}
                          </span>
                        ) : (
                          <span className="badge badge-success badge-sm">
                            {t("table.active")}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <div className="text-sm text-gray-600">
              {t("pagination", {
                from: tasks.length > 0 ? (currentPage - 1) * pageSize + 1 : 0,
                to: Math.min(currentPage * pageSize, totalCount),
                total: totalCount,
              })}
            </div>
            <div className="join">
              <button
                className="join-item btn btn-sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                «
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(
                  (page) =>
                    page === 1 ||
                    page === totalPages ||
                    (page >= currentPage - 1 && page <= currentPage + 1)
                )
                .map((page, idx, arr) => {
                  const showEllipsis = idx > 0 && page - arr[idx - 1] > 1;
                  return (
                    <span key={page}>
                      {showEllipsis && (
                        <span className="join-item btn btn-sm btn-disabled">
                          ...
                        </span>
                      )}
                      <button
                        className={`join-item btn btn-sm ${
                          page === currentPage ? "btn-active" : ""
                        }`}
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </button>
                    </span>
                  );
                })}
              <button
                className="join-item btn btn-sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                »
              </button>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="modal-action">
          <button onClick={handleClose} className="btn">
            {tCommon("close")}
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={handleClose}></div>

      <TaskTimeEntriesModal
        taskId={selectedTask?.id ?? null}
        taskName={selectedTask?.taskName ?? ""}
        taskDescription={selectedTask?.description}
        taskStatus={selectedTask?.status}
        isOpen={selectedTask !== null}
        onClose={() => setSelectedTask(null)}
        userRole={userRole}
        onTimeEntryUpdated={loadTasks}
      />
    </div>
  );
}
