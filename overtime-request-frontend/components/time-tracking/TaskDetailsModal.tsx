"use client";

import { useState, useEffect } from "react";
import { useTranslations } from 'next-intl';
import { Task, TimeEntry, TaskStatus, TaskPriority, UpdateTaskInput } from "@/types/time-tracking";
import { getTaskById, deleteTask, archiveTask, unarchiveTask, updateTask } from "@/lib/api/time-tracking";
import TaskStatusBadge from "./TaskStatusBadge";
import TaskPriorityBadge from "./TaskPriorityBadge";

const PRIORITY_OPTIONS: TaskPriority[] = ['Low', 'Medium', 'High', 'Critical'];

/**
 * Get allowed status options based on current status
 * Rules:
 * - ToDo: can go to InProgress or Completed
 * - InProgress: can only go to Completed (no going back to ToDo)
 * - Completed: no changes allowed (locked)
 */
function getAllowedStatusOptions(currentStatus: TaskStatus): TaskStatus[] {
  switch (currentStatus) {
    case 'ToDo':
      return ['ToDo', 'InProgress', 'Completed'];
    case 'InProgress':
      return ['InProgress', 'Completed']; // Cannot go back to ToDo
    case 'Completed':
      return ['Completed']; // Locked
    default:
      return ['ToDo', 'InProgress', 'Completed'];
  }
}

interface TaskDetailsModalProps {
  taskId: number | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
  onLogTime?: (taskId: number) => void;
  userId: number;
}

/**
 * TaskDetailsModal Component
 *
 * Displays detailed information about a task including:
 * - Project information
 * - Task details and description
 * - Progress and hours tracking
 * - Recent time entries
 * - Actions (archive, delete, log time)
 */
export default function TaskDetailsModal({
  taskId,
  isOpen,
  onClose,
  onUpdate,
  onLogTime,
  userId,
}: TaskDetailsModalProps) {
  const t = useTranslations('timeTracking.taskDetailsModal');
  const tStatus = useTranslations('timeTracking.status');
  const tPriority = useTranslations('timeTracking.priority');
  const [task, setTask] = useState<Task | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showArchivePrompt, setShowArchivePrompt] = useState(false);

  useEffect(() => {
    if (isOpen && taskId) {
      loadTask();
    }
  }, [isOpen, taskId]);

  const loadTask = async () => {
    if (!taskId) return;

    try {
      setIsLoading(true);
      const data = await getTaskById(taskId);
      setTask(data);
    } catch (err) {
      alert(t('errors.failedToLoad'));
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!task) return;

    try {
      setIsDeleting(true);
      await deleteTask(task.id);
      onUpdate();
      onClose();
    } catch (error) {
      alert(t('errors.failedToDelete'));
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleArchive = async () => {
    if (!task) return;

    try {
      setIsArchiving(true);
      if (task.isArchived) {
        await unarchiveTask(task.id, userId);
      } else {
        await archiveTask(task.id, userId);
      }
      onUpdate();
      onClose();
    } catch (error) {
      alert(t('errors.failedToArchive'));
    } finally {
      setIsArchiving(false);
    }
  };

  const handleLogTime = () => {
    if (task && onLogTime) {
      onLogTime(task.id);
      onClose();
    }
  };

  const handleStatusChange = async (newStatus: TaskStatus) => {
    if (!task || task.isArchived || task.userId !== userId) return;

    try {
      setIsUpdatingStatus(true);
      await updateTask(task.id, { status: newStatus }, userId);

      // If marking as Completed, show archive prompt
      if (newStatus === 'Completed') {
        setTask({ ...task, status: newStatus });
        setShowArchivePrompt(true);
      } else {
        await loadTask();
        onUpdate();
      }
    } catch (error) {
      alert(t('errors.failedToUpdateStatus'));
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handlePriorityChange = async (newPriority: TaskPriority) => {
    if (!task || task.isArchived || task.userId !== userId) return;

    try {
      setIsUpdatingStatus(true);
      await updateTask(task.id, { priority: newPriority }, userId);
      await loadTask();
      onUpdate();
    } catch (error) {
      alert(t('errors.failedToUpdatePriority'));
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleArchivePromptConfirm = async () => {
    setShowArchivePrompt(false);
    await handleArchive();
  };

  const handleArchivePromptCancel = () => {
    setShowArchivePrompt(false);
    loadTask();
    onUpdate();
  };

  const isTaskOwner = task?.userId === userId;
  const canEditStatusPriority = isTaskOwner && !task?.isArchived;

  if (!isOpen) return null;

  if (isLoading || !task) {
    return (
      <div className="modal modal-open">
        <div className="modal-box" role="dialog" aria-modal="true" aria-labelledby="task-details-modal-title">
          <div className="flex items-center justify-center py-12">
            <span className="loading loading-spinner loading-lg text-primary"></span>
          </div>
        </div>
        <div className="modal-backdrop" onClick={onClose}></div>
      </div>
    );
  }

  const progressPercent = task.estimatedHours > 0
    ? (task.actualHours / task.estimatedHours) * 100
    : 0;
  const hoursRemaining = Math.max(0, task.estimatedHours - task.actualHours);
  const isHoursExceeded = task.actualHours > task.estimatedHours;

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-3xl" role="dialog" aria-modal="true" aria-labelledby="task-details-modal-title">
        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div className="flex-1">
            <h3 className="font-bold text-2xl" id="task-details-modal-title">{task.taskName}</h3>
            <p className="text-gray-500 text-sm mt-1">
              {t('created', { date: new Date(task.createdAt).toLocaleString() })}
            </p>
          </div>
          <div className="flex gap-2">
            {task.isArchived ? (
              <span className="badge badge-ghost badge-lg">{t('archived')}</span>
            ) : (
              <span className="badge badge-success badge-lg">{t('active')}</span>
            )}
          </div>
        </div>

        {/* Archive Prompt Modal */}
        {showArchivePrompt && (
          <div className="alert alert-info mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <div className="flex-1">
              <h3 className="font-bold">{t('archivePromptTitle')}</h3>
              <p className="text-sm">{t('archivePromptMessage')}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={handleArchivePromptCancel} className="btn btn-sm btn-ghost">
                {t('keepActive')}
              </button>
              <button onClick={handleArchivePromptConfirm} className="btn btn-sm btn-primary">
                {t('archiveNow')}
              </button>
            </div>
          </div>
        )}

        {/* Status and Priority */}
        <div className="mb-6">
          <h4 className="font-semibold text-lg mb-3">{t('statusAndPriority')}</h4>
          <div className="grid grid-cols-2 gap-4 bg-base-200 p-4 rounded-lg">
            <div>
              <p className="text-sm text-gray-500 mb-2">{t('status')}</p>
              {canEditStatusPriority ? (
                <select
                  value={task.status}
                  onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
                  className="select select-bordered select-sm w-full max-w-xs"
                  disabled={isUpdatingStatus || task.status === 'Completed'}
                >
                  {getAllowedStatusOptions(task.status).map((status) => (
                    <option key={status} value={status}>
                      {tStatus(status)}
                    </option>
                  ))}
                </select>
              ) : (
                <TaskStatusBadge status={task.status} />
              )}
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-2">{t('priorityLabel')}</p>
              {canEditStatusPriority ? (
                <select
                  value={task.priority}
                  onChange={(e) => handlePriorityChange(e.target.value as TaskPriority)}
                  className="select select-bordered select-sm w-full max-w-xs"
                  disabled={isUpdatingStatus}
                >
                  {PRIORITY_OPTIONS.map((priority) => (
                    <option key={priority} value={priority}>
                      {tPriority(priority)}
                    </option>
                  ))}
                </select>
              ) : (
                <TaskPriorityBadge priority={task.priority} />
              )}
            </div>
          </div>
        </div>

        {/* Project Info */}
        <div className="mb-6">
          <h4 className="font-semibold text-lg mb-3">{t('projectInfo')}</h4>
          <div className="grid grid-cols-2 gap-4 bg-base-200 p-4 rounded-lg">
            <div>
              <p className="text-sm text-gray-500">{t('project')}</p>
              <p className="font-semibold">{task.projectName}</p>
              <p className="text-sm text-gray-500">{task.projectCode}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">{t('projectDescription')}</p>
              <p className="font-semibold">{task.projectDescription}</p>
            </div>
            {task.projectStartDate && (
              <div>
                <p className="text-sm text-gray-500">{t('projectStartDate')}</p>
                <p className="font-semibold">
                  {new Date(task.projectStartDate).toLocaleDateString()}
                </p>
              </div>
            )}
            {task.projectEndDate && (
              <div>
                <p className="text-sm text-gray-500">{t('projectEndDate')}</p>
                <p className="font-semibold">
                  {new Date(task.projectEndDate).toLocaleDateString()}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Task Details */}
        <div className="mb-6">
          <h4 className="font-semibold text-lg mb-3">{t('taskDetails')}</h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">{t('startDate')}</p>
              <p className="font-semibold">{new Date(task.startDate).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">{t('endDate')}</p>
              <p className="font-semibold">{new Date(task.endDate).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">{t('estimatedHours')}</p>
              <p className="font-semibold">{task.estimatedHours.toFixed(1)} hrs</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">{t('actualHours')}</p>
              <p className="font-semibold">{task.actualHours.toFixed(1)} hrs</p>
            </div>
          </div>
        </div>

        {/* Description */}
        {task.description && (
          <div className="mb-6">
            <h4 className="font-semibold text-lg mb-2">{t('description')}</h4>
            <div className="bg-base-200 p-4 rounded-lg">
              <p className="text-gray-700 whitespace-pre-wrap">{task.description}</p>
            </div>
          </div>
        )}

        {/* Progress */}
        <div className="mb-6">
          <h4 className="font-semibold text-lg mb-3">{t('progress')}</h4>
          <div className="bg-base-200 p-4 rounded-lg">
            <div className="flex justify-between items-center mb-3">
              <span className="font-medium">
                {task.actualHours.toFixed(1)}h / {task.estimatedHours.toFixed(1)}h
              </span>
              <span
                className={`badge ${
                  isHoursExceeded
                    ? "badge-error"
                    : progressPercent >= 80
                      ? "badge-warning"
                      : "badge-success"
                }`}
              >
                {progressPercent.toFixed(0)}%
              </span>
            </div>
            <div className="w-full bg-gray-300 rounded-full h-3 overflow-hidden">
              <div
                className={`h-3 rounded-full transition-all ${
                  isHoursExceeded ? "bg-error" : progressPercent >= 80 ? "bg-warning" : "bg-primary"
                }`}
                style={{ width: `${Math.min(100, progressPercent)}%` }}
              />
            </div>
            <div className="mt-2 text-sm text-gray-600">
              {isHoursExceeded ? (
                <span className="text-error font-medium">{t('hoursExceeded')}</span>
              ) : (
                t('remaining', { hours: hoursRemaining.toFixed(1) })
              )}
            </div>
          </div>
        </div>

        {/* Recent Time Entries */}
        {task.recentTimeEntries && task.recentTimeEntries.length > 0 && (
          <div className="mb-6">
            <h4 className="font-semibold text-lg mb-3">{t('recentTimeEntries')}</h4>
            <div className="space-y-2">
              {task.recentTimeEntries.map((entry: TimeEntry) => (
                <div key={entry.id} className="flex justify-between items-start p-3 bg-base-200 rounded-lg">
                  <div className="flex-1">
                    <p className="font-medium">{new Date(entry.date).toLocaleDateString()}</p>
                    {entry.notes && <p className="text-sm text-gray-600">{entry.notes}</p>}
                  </div>
                  <span className="font-semibold">{entry.hours.toFixed(2)}h</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Timestamps */}
        <div className="mb-6">
          <h4 className="font-semibold text-lg mb-3">{t('timestamps')}</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500">{t('createdAt')}</p>
              <p>{new Date(task.createdAt).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-gray-500">{t('lastUpdated')}</p>
              <p>{new Date(task.updatedAt).toLocaleString()}</p>
            </div>
            {task.archivedAt && (
              <div>
                <p className="text-gray-500">{t('archivedAt')}</p>
                <p>{new Date(task.archivedAt).toLocaleString()}</p>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="modal-action">
          {!task.isArchived && (
            <>
              {showDeleteConfirm ? (
                <div className="flex gap-2 items-center">
                  <span className="text-sm text-error">{t('deleteConfirm')}</span>
                  <button
                    onClick={handleDelete}
                    className="btn btn-error btn-sm"
                    disabled={isDeleting}
                  >
                    {isDeleting ? (
                      <span className="loading loading-spinner loading-xs"></span>
                    ) : (
                      t('confirmDelete')
                    )}
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="btn btn-ghost btn-sm"
                    disabled={isDeleting}
                  >
                    {t('cancel')}
                  </button>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    className="btn btn-error btn-outline"
                    disabled={isArchiving}
                  >
                    {t('delete')}
                  </button>
                  <button
                    onClick={handleArchive}
                    className="btn btn-ghost"
                    disabled={isArchiving}
                  >
                    {isArchiving ? (
                      <span className="loading loading-spinner loading-sm"></span>
                    ) : (
                      t('archive')
                    )}
                  </button>
                  {onLogTime && (
                    <button onClick={handleLogTime} className="btn btn-primary">
                      {t('logTime')}
                    </button>
                  )}
                </>
              )}
            </>
          )}
          {task.isArchived && (
            <button
              onClick={handleArchive}
              className="btn btn-success"
              disabled={isArchiving}
            >
              {isArchiving ? (
                <span className="loading loading-spinner loading-sm"></span>
              ) : (
                t('unarchive')
              )}
            </button>
          )}
          <button onClick={onClose} className="btn" disabled={isDeleting || isArchiving}>
            {t('close')}
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose}></div>
    </div>
  );
}
