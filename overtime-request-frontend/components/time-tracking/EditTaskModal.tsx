"use client";

import { useState, useEffect } from "react";
import { useTranslations } from 'next-intl';
import { TaskSummary, UpdateTaskInput, TaskPriority } from "@/types/time-tracking";
import { updateTask } from "@/lib/api/time-tracking";
import { CharacterLimits, exceedsLimit } from "@/lib/validation/character-limits";
import { validateTaskDates } from "@/lib/validation/task-dates";
import { usePreventScrollOnNumberInput } from "@/hooks/usePreventScrollOnNumberInput";

const PRIORITY_OPTIONS: TaskPriority[] = ['Low', 'Medium', 'High', 'Critical'];

type UserRole = 'Employee' | 'PM' | 'GM';

interface EditTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  task: TaskSummary | null;
  userId: number;
  userRole?: UserRole;
}

/**
 * EditTaskModal Component
 *
 * Modal form for editing an existing task.
 * Allows editing: TaskName, Priority, StartDate, EndDate, Description
 * Cannot edit tasks that are Completed.
 */
export default function EditTaskModal({
  isOpen,
  onClose,
  onSuccess,
  task,
  userId,
  userRole = 'Employee',
}: EditTaskModalProps) {
  const t = useTranslations('timeTracking.editTaskModal');
  const tPriority = useTranslations('timeTracking.priority');
  const preventScroll = usePreventScrollOnNumberInput();

  const [formData, setFormData] = useState<UpdateTaskInput>({
    taskName: "",
    description: "",
    startDate: "",
    endDate: "",
    priority: 'Low',
    estimatedHours: 0,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Initialize form data when task changes
  useEffect(() => {
    if (task && isOpen) {
      setFormData({
        taskName: task.taskName,
        description: task.description || "",
        startDate: task.startDate.split("T")[0],
        endDate: task.endDate.split("T")[0],
        priority: task.priority,
        estimatedHours: task.estimatedHours,
      });
      setErrors({});
    }
  }, [task, isOpen]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.taskName?.trim()) {
      newErrors.taskName = t('validation.taskNameRequired');
    } else if (exceedsLimit(formData.taskName, 'TaskName')) {
      newErrors.taskName = t('validation.taskNameTooLong');
    }
    if (formData.description && exceedsLimit(formData.description, 'TaskDescription')) {
      newErrors.description = t('validation.descriptionTooLong');
    }
    Object.assign(
      newErrors,
      validateTaskDates(formData, t, {
        originalStartDate: task?.startDate.split("T")[0],
        originalEndDate: task?.endDate.split("T")[0],
      })
    );
    if (!formData.estimatedHours || formData.estimatedHours <= 0) {
      newErrors.estimatedHours = t('validation.estimatedHoursRequired');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!task) return;

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      await updateTask(task.id, formData, userId);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } }; message?: string };
      setErrors({
        submit: error.response?.data?.message || error.message || t('errors.updateTask'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field: keyof UpdateTaskInput, value: string | number) => {
    // Handle numeric conversion for estimatedHours
    const processedValue = field === 'estimatedHours'
      ? (value === '' ? 0 : parseFloat(value as string))
      : value;

    setFormData((prev) => ({ ...prev, [field]: processedValue }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setErrors({});
      onClose();
    }
  };

  if (!isOpen || !task) return null;

  // Prevent editing completed tasks
  if (task.status === 'Completed') {
    return (
      <div className="modal modal-open">
        <div className="modal-box" role="dialog" aria-modal="true">
          <div className="alert alert-warning">
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <span>{t('errors.taskCompleted')}</span>
          </div>
          <div className="modal-action">
            <button type="button" onClick={handleClose} className="btn">
              {t('cancel')}
            </button>
          </div>
        </div>
        <div className="modal-backdrop" onClick={handleClose}></div>
      </div>
    );
  }

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-2xl" role="dialog" aria-modal="true" aria-labelledby="edit-task-modal-title">
        <h3 className="font-bold text-2xl mb-6" id="edit-task-modal-title">{t('title')}</h3>

        {errors.submit && (
          <div className="alert alert-error mb-4" role="alert">
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span>{errors.submit}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Task Name */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t('taskName')} <span className="text-error">*</span>
              </span>
            </label>
            <input
              type="text"
              placeholder={t('taskNamePlaceholder')}
              className={`input input-bordered ${errors.taskName ? "input-error" : ""}`}
              value={formData.taskName || ""}
              onChange={(e) => handleChange("taskName", e.target.value)}
              maxLength={CharacterLimits.TaskName}
              disabled={isSubmitting}
              required
            />
            {errors.taskName && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.taskName}</span>
              </label>
            )}
          </div>

          {/* Description */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">{t('description')}</span>
            </label>
            <textarea
              placeholder={t('descriptionPlaceholder')}
              className={`textarea textarea-bordered h-24 ${errors.description ? "textarea-error" : ""}`}
              value={formData.description || ""}
              onChange={(e) => handleChange("description", e.target.value)}
              maxLength={CharacterLimits.TaskDescription}
              disabled={isSubmitting}
            />
            {errors.description && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.description}</span>
              </label>
            )}
          </div>

          {/* Estimated Hours - Only PM and GM can edit */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t('estimatedHours')} <span className="text-error">*</span>
              </span>
            </label>
            <input
              type="number"
              placeholder={t('estimatedHoursPlaceholder')}
              className={`input input-bordered ${errors.estimatedHours ? "input-error" : ""} ${userRole === 'Employee' ? "input-disabled" : ""}`}
              value={formData.estimatedHours || ""}
              onChange={(e) => handleChange("estimatedHours", e.target.value)}
              min="0.25"
              step="0.25"
              disabled={isSubmitting || userRole === 'Employee'}
              required
              onWheel={preventScroll}
            />
            {userRole === 'Employee' && (
              <label className="label">
                <span className="label-text-alt text-info">{t('estimatedHoursReadOnly')}</span>
              </label>
            )}
            {errors.estimatedHours && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.estimatedHours}</span>
              </label>
            )}
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-2 gap-4">
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">
                  {t('startDate')} <span className="text-error">*</span>
                </span>
              </label>
              <input
                type="date"
                className={`input input-bordered ${errors.startDate ? "input-error" : ""}`}
                value={formData.startDate || ""}
                onChange={(e) => handleChange("startDate", e.target.value)}
                disabled={isSubmitting}
                required
              />
              {errors.startDate && (
                <label className="label">
                  <span className="label-text-alt text-error">{errors.startDate}</span>
                </label>
              )}
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">
                  {t('endDate')} <span className="text-error">*</span>
                </span>
              </label>
              <input
                type="date"
                className={`input input-bordered ${errors.endDate ? "input-error" : ""}`}
                value={formData.endDate || ""}
                onChange={(e) => handleChange("endDate", e.target.value)}
                min={formData.startDate}
                disabled={isSubmitting}
                required
              />
              {errors.endDate && (
                <label className="label">
                  <span className="label-text-alt text-error">{errors.endDate}</span>
                </label>
              )}
            </div>
          </div>

          {/* Priority */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">{t('priority')}</span>
            </label>
            <select
              value={formData.priority || 'Low'}
              onChange={(e) => handleChange("priority", e.target.value)}
              className="select select-bordered w-full"
              disabled={isSubmitting}
            >
              {PRIORITY_OPTIONS.map((priority) => (
                <option key={priority} value={priority}>
                  {tPriority(priority)}
                </option>
              ))}
            </select>
          </div>
        </form>

        {/* Actions */}
        <div className="modal-action">
          <button
            type="button"
            onClick={handleClose}
            className="btn btn-ghost"
            disabled={isSubmitting}
          >
            {t('cancel')}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="btn btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                {t('saving')}
              </>
            ) : (
              t('save')
            )}
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={handleClose}></div>
    </div>
  );
}
