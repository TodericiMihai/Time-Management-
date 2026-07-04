"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Project, ProjectTeamMember } from "@/types/project";
import { CreateTaskInput, TaskPriority } from "@/types/time-tracking";
import { projectsApi } from "@/lib/api/projects";
import { createTask } from "@/lib/api/time-tracking";
import { CharacterLimits, exceedsLimit } from "@/lib/validation/character-limits";
import { validateTaskDates } from "@/lib/validation/task-dates";
import { usePreventScrollOnNumberInput } from "@/hooks/usePreventScrollOnNumberInput";

const PRIORITY_OPTIONS: TaskPriority[] = ['Low', 'Medium', 'High', 'Critical'];

interface AssignTaskModalProps {
  isOpen: boolean;
  project: Project | null;
  currentUserId: number;
  onClose: () => void;
  onTaskCreated?: () => void;
}

export default function AssignTaskModal({
  isOpen,
  project,
  currentUserId,
  onClose,
  onTaskCreated,
}: AssignTaskModalProps) {
  const t = useTranslations("pm.assignTaskModal");
  const tCommon = useTranslations("common");
  const tPriority = useTranslations("timeTracking.priority");
  const preventScroll = usePreventScrollOnNumberInput();

  const [teamMembers, setTeamMembers] = useState<ProjectTeamMember[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [formData, setFormData] = useState<CreateTaskInput>({
    projectId: "",
    taskName: "",
    description: "",
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0],
    estimatedHours: 0,
    priority: 'Low',
  });
  const [isLoadingTeam, setIsLoadingTeam] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen && project) {
      loadTeamMembers();
      setFormData((prev) => ({
        ...prev,
        projectId: project.projectCode,
      }));
    }
  }, [isOpen, project]);

  const loadTeamMembers = async () => {
    if (!project) return;

    setIsLoadingTeam(true);
    setErrors({});

    try {
      const team = await projectsApi.getProjectTeam(project.projectCode);
      setTeamMembers(team);
    } catch (err) {
      console.error("Failed to load team members:", err);
      setErrors({ team: t("errors.loadTeamMembers") });
    } finally {
      setIsLoadingTeam(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!selectedUserId) {
      newErrors.assignee = t("validation.assigneeRequired");
    }
    if (!formData.taskName.trim()) {
      newErrors.taskName = t("validation.taskNameRequired");
    } else if (exceedsLimit(formData.taskName, 'TaskName')) {
      newErrors.taskName = t("validation.taskNameTooLong");
    }
    if (exceedsLimit(formData.description, 'TaskDescription')) {
      newErrors.description = t("validation.descriptionTooLong");
    }
    Object.assign(newErrors, validateTaskDates(formData, t));
    if (formData.estimatedHours <= 0) {
      newErrors.estimatedHours = t("validation.estimatedHoursRequired");
    }
    if (formData.estimatedHours > 999999.99) {
      newErrors.estimatedHours = t("validation.estimatedHoursTooLarge");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm() || !selectedUserId) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      // Create task for the selected team member
      // userId = selectedUserId (the task owner/assignee)
      // assignedByUserId = currentUserId (the PM doing the assignment)
      await createTask(selectedUserId, formData, currentUserId);
      resetForm();
      onClose();
      onTaskCreated?.();
    } catch (err: any) {
      console.error("Failed to assign task:", err);
      setErrors({
        submit: err.response?.data?.message || err.message || t("errors.assignTask"),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setSelectedUserId(null);
    setFormData({
      projectId: project?.projectCode || "",
      taskName: "",
      description: "",
      startDate: new Date().toISOString().split("T")[0],
      endDate: new Date().toISOString().split("T")[0],
      estimatedHours: 0,
      priority: 'Low',
    });
    setErrors({});
    setTeamMembers([]);
  };

  const handleChange = (field: keyof CreateTaskInput, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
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

  if (!isOpen || !project) return null;

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true">
      <div className="modal-box max-w-2xl">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h3 className="font-bold text-2xl">{t("title")}</h3>
            <p className="text-gray-500 mt-1">
              {project.projectCode} - {project.projectDescription}
            </p>
          </div>
          <button
            onClick={handleClose}
            className="btn btn-sm btn-circle btn-ghost"
            aria-label="Close"
            disabled={isSubmitting}
          >
            ✕
          </button>
        </div>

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

        {errors.team && (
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
            <span>{errors.team}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Project (Read-only) */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">{t("project")}</span>
            </label>
            <input
              type="text"
              value={`${project.projectCode} - ${project.projectDescription}`}
              className="input input-bordered bg-base-200"
              disabled
              readOnly
            />
          </div>

          {/* Assign To (Team Member Selection) */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t("assignTo")} <span className="text-error">*</span>
              </span>
            </label>
            <select
              value={selectedUserId ?? ""}
              onChange={(e) => {
                const value = e.target.value ? parseInt(e.target.value, 10) : null;
                setSelectedUserId(value);
                if (errors.assignee) {
                  setErrors((prev) => {
                    const newErrors = { ...prev };
                    delete newErrors.assignee;
                    return newErrors;
                  });
                }
              }}
              className={`select select-bordered w-full ${errors.assignee ? "select-error" : ""}`}
              disabled={isSubmitting || isLoadingTeam}
            >
              <option value="">
                {isLoadingTeam ? tCommon("loading") : t("assignToPlaceholder")}
              </option>
              {teamMembers.map((member) => (
                <option key={member.userId} value={member.userId}>
                  {member.displayName} ({member.email})
                </option>
              ))}
            </select>
            {errors.assignee && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.assignee}</span>
              </label>
            )}
            {teamMembers.length === 0 && !isLoadingTeam && !errors.team && (
              <label className="label">
                <span className="label-text-alt text-warning">
                  {t("noTeamMembers")}
                </span>
              </label>
            )}
          </div>

          {/* Task Name */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t("taskName")} <span className="text-error">*</span>
              </span>
            </label>
            <input
              type="text"
              placeholder={t("taskNamePlaceholder")}
              className={`input input-bordered ${errors.taskName ? "input-error" : ""}`}
              value={formData.taskName}
              onChange={(e) => handleChange("taskName", e.target.value)}
              maxLength={CharacterLimits.TaskName}
              disabled={isSubmitting}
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
              <span className="label-text font-semibold">{t("description")}</span>
            </label>
            <textarea
              placeholder={t("descriptionPlaceholder")}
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
                  {t("startDate")} <span className="text-error">*</span>
                </span>
              </label>
              <input
                type="date"
                className={`input input-bordered ${errors.startDate ? "input-error" : ""}`}
                value={formData.startDate}
                onChange={(e) => handleChange("startDate", e.target.value)}
                disabled={isSubmitting}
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
                  {t("endDate")} <span className="text-error">*</span>
                </span>
              </label>
              <input
                type="date"
                className={`input input-bordered ${errors.endDate ? "input-error" : ""}`}
                value={formData.endDate}
                onChange={(e) => handleChange("endDate", e.target.value)}
                min={formData.startDate}
                disabled={isSubmitting}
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
                {t("estimatedHours")} <span className="text-error">*</span>
              </span>
            </label>
            <input
              type="number"
              step="0.25"
              min="0.25"
              max="999999.99"
              placeholder={t("estimatedHoursPlaceholder")}
              className={`input input-bordered ${errors.estimatedHours ? "input-error" : ""}`}
              value={formData.estimatedHours || ""}
              onChange={(e) => handleChange("estimatedHours", parseFloat(e.target.value) || 0)}
              disabled={isSubmitting}
              onWheel={preventScroll}
            />
            {errors.estimatedHours && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.estimatedHours}</span>
              </label>
            )}
            <label className="label">
              <span className="label-text-alt text-gray-500">
                {t("estimatedHoursHint")}
              </span>
            </label>
          </div>

          {/* Priority */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">{t("priority")}</span>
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
                {t("priorityHint")}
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
            {tCommon("cancel")}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="btn btn-primary"
            disabled={isSubmitting || teamMembers.length === 0 || !selectedUserId}
          >
            {isSubmitting ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                {t("assigning")}
              </>
            ) : (
              t("submit")
            )}
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={handleClose}></div>
    </div>
  );
}
