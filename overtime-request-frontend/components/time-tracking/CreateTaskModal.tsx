"use client";

import { useState, useEffect } from "react";
import { useTranslations } from 'next-intl';
import { CreateTaskInput, UserProject, TaskPriority } from "@/types/time-tracking";
import { getUserProjects } from "@/lib/api/time-tracking";
import { CharacterLimits, exceedsLimit } from "@/lib/validation/character-limits";
import { validateTaskDates } from "@/lib/validation/task-dates";
import { usePreventScrollOnNumberInput } from "@/hooks/usePreventScrollOnNumberInput";

const PRIORITY_OPTIONS: TaskPriority[] = ['Low', 'Medium', 'High', 'Critical'];

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateTaskInput) => Promise<void>;
  userId: number;
}

/**
 * CreateTaskModal Component
 *
 * Modal form for creating a new task.
 * Loads user's assigned projects and validates input.
 */
export default function CreateTaskModal({
  isOpen,
  onClose,
  onSubmit,
  userId,
}: CreateTaskModalProps) {
  const t = useTranslations('timeTracking.createTaskModal');
  const preventScroll = usePreventScrollOnNumberInput();

  const [projects, setProjects] = useState<UserProject[]>([]);
  const [formData, setFormData] = useState<CreateTaskInput>({
    projectId: "",
    taskName: "",
    description: "",
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0],
    estimatedHours: 0,
    priority: 'Low',
  });
  const tPriority = useTranslations('timeTracking.priority');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);

  // Load user's projects when modal opens
  useEffect(() => {
    if (isOpen) {
      loadProjects();
    }
  }, [isOpen, userId]);

  const loadProjects = async () => {
    try {
      setIsLoadingProjects(true);
      const data = await getUserProjects(userId);
      // Show all assigned projects (not just active ones)
      // Users should see projects they're assigned to even if outside active date range
      setProjects(data);
    } catch (err) {
      setErrors({ projects: t('errors.loadProjects') });
    } finally {
      setIsLoadingProjects(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.projectId.trim()) {
      newErrors.projectId = t('validation.projectRequired');
    }
    if (!formData.taskName.trim()) {
      newErrors.taskName = t('validation.taskNameRequired');
    } else if (exceedsLimit(formData.taskName, 'TaskName')) {
      newErrors.taskName = t('validation.taskNameTooLong');
    }
    if (exceedsLimit(formData.description, 'TaskDescription')) {
      newErrors.description = t('validation.descriptionTooLong');
    }
    Object.assign(newErrors, validateTaskDates(formData, t));
    if (formData.estimatedHours <= 0) {
      newErrors.estimatedHours = t('validation.estimatedHoursRequired');
    }
    if (formData.estimatedHours > 999999.99) {
      newErrors.estimatedHours = t('validation.estimatedHoursTooLarge');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      await onSubmit(formData);
      resetForm();
      onClose();
    } catch (err: any) {
      setErrors({
        submit: err.response?.data?.message || err.message || t('errors.createTask'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      projectId: "",
      taskName: "",
      description: "",
      startDate: new Date().toISOString().split("T")[0],
      endDate: new Date().toISOString().split("T")[0],
      estimatedHours: 0,
      priority: 'Low',
    });
    setErrors({});
  };

  const handleChange = (field: keyof CreateTaskInput, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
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
      resetForm();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-2xl" role="dialog" aria-modal="true" aria-labelledby="create-task-modal-title">
        <h3 className="font-bold text-2xl mb-6" id="create-task-modal-title">{t('title')}</h3>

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

        {errors.projects && (
          <div className="alert alert-warning mb-4" role="alert">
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
            <span>{errors.projects}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Project Selection */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t('project')} <span className="text-error">*</span>
              </span>
            </label>
            <select
              value={formData.projectId}
              onChange={(e) => handleChange("projectId", e.target.value)}
              className={`select select-bordered w-full ${errors.projectId ? "select-error" : ""}`}
              disabled={isSubmitting || isLoadingProjects}
              required
            >
              <option value="">
                {isLoadingProjects ? t('loadingProjects') : t('projectPlaceholder')}
              </option>
              {projects.map((project) => (
                <option key={project.projectId} value={project.projectId}>
                  {project.projectCode} - {project.projectDescription}
                </option>
              ))}
            </select>
            {errors.projectId && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.projectId}</span>
              </label>
            )}
            {projects.length === 0 && !isLoadingProjects && !errors.projects && (
              <label className="label">
                <span className="label-text-alt text-warning">
                  {t('noProjects')}
                </span>
              </label>
            )}
          </div>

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
              value={formData.taskName}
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
              value={formData.description}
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
                value={formData.startDate}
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
                value={formData.endDate}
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

          {/* Estimated Hours */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t('estimatedHours')} <span className="text-error">*</span>
              </span>
            </label>
            <input
              type="number"
              step="0.25"
              min="0.25"
              max="999999.99"
              placeholder={t('estimatedHoursPlaceholder')}
              className={`input input-bordered ${errors.estimatedHours ? "input-error" : ""}`}
              value={formData.estimatedHours || ""}
              onChange={(e) => handleChange("estimatedHours", parseFloat(e.target.value) || 0)}
              disabled={isSubmitting}
              required
              onWheel={preventScroll}
            />
            {errors.estimatedHours && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.estimatedHours}</span>
              </label>
            )}
            <label className="label">
              <span className="label-text-alt text-gray-500">
                {t('estimatedHoursHint')}
              </span>
            </label>
          </div>

          {/* Priority */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">{t('priority')}</span>
            </label>
            <select
              value={formData.priority || 'Low'}
              onChange={(e) => handleChange("priority", e.target.value as TaskPriority)}
              className="select select-bordered w-full"
              disabled={isSubmitting}
            >
              {PRIORITY_OPTIONS.map((priority) => (
                <option key={priority} value={priority}>
                  {tPriority(priority)}
                </option>
              ))}
            </select>
            <label className="label">
              <span className="label-text-alt text-gray-500">
                {t('priorityHint')}
              </span>
            </label>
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
            disabled={isSubmitting || projects.length === 0}
          >
            {isSubmitting ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                {t('creating')}
              </>
            ) : (
              t('submit')
            )}
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={handleClose}></div>
    </div>
  );
}
