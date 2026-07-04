"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { User } from "@/types/auth";
import { ManagerRole, BulkCreateReportingLineDto, ReportingLine } from "@/lib/api/admin";
import { ProjectSummary } from "@/types/project";

interface ReportingLineModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: BulkCreateReportingLineDto) => Promise<void>;
  mode: "create" | "edit";
  users: User[];
  projects: ProjectSummary[];
  reportingLine?: ReportingLine | null;
}

interface FormData {
  gmId: number | null;
  pmId: number | null;
  userIds: number[];
  projectId: string;
}

export default function ReportingLineModal({
  isOpen,
  onClose,
  onSave,
  mode,
  users,
  projects,
  reportingLine,
}: ReportingLineModalProps) {
  const t = useTranslations("admin.hierarchy.modal");
  const tCommon = useTranslations("common");

  const [formData, setFormData] = useState<FormData>({
    gmId: null,
    pmId: null,
    userIds: [],
    projectId: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter users by role
  const gms = users.filter((u) => u.role === "GM" && u.isActive);
  const pms = users.filter((u) => u.role === "PM" && u.isActive);
  const regularUsers = users.filter((u) => u.role === "User" && u.isActive);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      if (mode === "edit" && reportingLine) {
        // Populate form for edit mode
        setFormData({
          gmId: reportingLine.managerRole === "GM" ? reportingLine.manager.id : null,
          pmId: reportingLine.managerRole === "PM" ? reportingLine.manager.id : null,
          userIds: [reportingLine.reporter.id],
          projectId: reportingLine.projectId,
        });
      } else {
        // Reset for create mode
        setFormData({
          gmId: null,
          pmId: null,
          userIds: [],
          projectId: "",
        });
      }
      setErrors({});
    }
  }, [isOpen, mode, reportingLine]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.gmId) {
      newErrors.gmId = t("validation.gmRequired");
    }

    if (formData.userIds.length === 0) {
      newErrors.userIds = t("validation.usersRequired");
    }

    if (!formData.projectId) {
      newErrors.projectId = t("validation.projectRequired");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setIsSubmitting(true);

      // Determine manager and manager role
      const managerId = formData.pmId || formData.gmId!;
      const managerRole: ManagerRole = formData.pmId ? "PM" : "GM";

      const bulkDto: BulkCreateReportingLineDto = {
        reporterIds: formData.userIds,
        managerId,
        managerRole,
        gmId: formData.gmId!,
        projectId: formData.projectId,
      };

      await onSave(bulkDto);
      onClose();
    } catch (error) {
      setErrors({
        submit: error instanceof Error ? error.message : "Failed to save reporting line",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUserToggle = (userId: number) => {
    setFormData((prev) => ({
      ...prev,
      userIds: prev.userIds.includes(userId)
        ? prev.userIds.filter((id) => id !== userId)
        : [...prev.userIds, userId],
    }));
  };

  const handleSelectAllUsers = () => {
    setFormData((prev) => ({
      ...prev,
      userIds: prev.userIds.length === regularUsers.length
        ? []
        : regularUsers.map((u) => u.id),
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-3xl" role="dialog" aria-modal="true" aria-labelledby="reporting-line-modal-title">
        <h3 className="font-bold text-xl mb-4" id="reporting-line-modal-title">
          {mode === "create" ? t("createTitle") : t("editTitle")}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Select GM */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t("selectGm")} <span className="text-red-500">*</span>
              </span>
            </label>
            <select
              className={`select select-bordered w-full ${
                errors.gmId ? "select-error" : ""
              }`}
              value={formData.gmId || ""}
              onChange={(e) =>
                setFormData({ ...formData, gmId: Number(e.target.value) })
              }
              disabled={mode === "edit"}
            >
              <option value="">{t("chooseGm")}</option>
              {gms.map((gm) => (
                <option key={gm.id} value={gm.id}>
                  {gm.displayName} ({gm.upn})
                </option>
              ))}
            </select>
            {errors.gmId && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.gmId}</span>
              </label>
            )}
            {gms.length === 0 && (
              <label className="label">
                <span className="label-text-alt text-warning">
                  {t("noGmsAvailable")}
                </span>
              </label>
            )}
          </div>

          {/* Section 2: Select PM (Optional) */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t("selectPm")}
              </span>
              <span className="label-text-alt text-info">
                {t("leaveEmptyForDirectGm")}
              </span>
            </label>
            <select
              className="select select-bordered w-full"
              value={formData.pmId || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  pmId: e.target.value ? Number(e.target.value) : null,
                })
              }
              disabled={mode === "edit"}
            >
              <option value="">{t("noPmDirectGm")}</option>
              {pms.map((pm) => (
                <option key={pm.id} value={pm.id}>
                  {pm.displayName} ({pm.upn})
                </option>
              ))}
            </select>
            {pms.length === 0 && (
              <label className="label">
                <span className="label-text-alt text-info">
                  {t("noPmsAvailable")}
                </span>
              </label>
            )}
          </div>

          {/* Section 3: Select Users (Multi-select) */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t("selectUsers")} <span className="text-red-500">*</span>
              </span>
              <button
                type="button"
                onClick={handleSelectAllUsers}
                className="label-text-alt link link-primary"
              >
                {formData.userIds.length === regularUsers.length
                  ? t("deselectAll")
                  : t("selectAll")}
              </button>
            </label>
            <div
              className={`border rounded-lg p-3 max-h-60 overflow-y-auto ${
                errors.userIds ? "border-error" : "border-base-300"
              }`}
            >
              {regularUsers.length === 0 ? (
                <div className="text-center text-gray-500 py-4">
                  {t("noUsersAvailable")}
                </div>
              ) : (
                <div className="space-y-2">
                  {regularUsers.map((user) => (
                    <label
                      key={user.id}
                      className="flex items-center gap-2 p-2 hover:bg-base-200 rounded cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        className="checkbox checkbox-sm"
                        checked={formData.userIds.includes(user.id)}
                        onChange={() => handleUserToggle(user.id)}
                        disabled={mode === "edit"}
                      />
                      <div className="flex-1">
                        <div className="font-medium">{user.displayName}</div>
                        <div className="text-sm text-gray-500">{user.upn}</div>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
            {errors.userIds && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.userIds}</span>
              </label>
            )}
            {formData.userIds.length > 0 && (
              <label className="label">
                <span className="label-text-alt text-success">
                  {t("usersSelected", { count: formData.userIds.length })}
                </span>
              </label>
            )}
          </div>

          {/* Section 4: Select Project */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t("selectProject")} <span className="text-red-500">*</span>
              </span>
            </label>
            <select
              className={`select select-bordered w-full ${
                errors.projectId ? "select-error" : ""
              }`}
              value={formData.projectId}
              onChange={(e) =>
                setFormData({ ...formData, projectId: e.target.value })
              }
            >
              <option value="">{t("chooseProject")}</option>
              {projects.map((project) => (
                <option key={project.projectCode} value={project.projectCode}>
                  {project.projectCode} - {project.projectDescription}
                </option>
              ))}
            </select>
            {errors.projectId && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.projectId}</span>
              </label>
            )}
          </div>

          {/* Error Message */}
          {errors.submit && (
            <div className="alert alert-error" role="alert">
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
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
              <span>{errors.submit}</span>
            </div>
          )}

          {/* Summary Preview */}
          {formData.gmId && formData.userIds.length > 0 && formData.projectId && (
            <div className="alert alert-info" role="alert">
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
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <div className="text-sm">
                <div className="font-semibold">{t("summary")}</div>
                <div>
                  {t("usersWillReportTo", { count: formData.userIds.length })}{" "}
                  {formData.pmId
                    ? `PM: ${pms.find((p) => p.id === formData.pmId)?.displayName}`
                    : `GM: ${gms.find((g) => g.id === formData.gmId)?.displayName}`}
                  {" "}{t("onProject")}{" "}
                  {projects.find((p) => p.projectCode === formData.projectId)
                    ?.projectCode}
                </div>
                {formData.pmId && (
                  <div className="text-xs mt-1">
                    {t("pmReportsToGmSummary", { name: gms.find((g) => g.id === formData.gmId)?.displayName || "" })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Modal Actions */}
          <div className="modal-action">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              disabled={isSubmitting}
            >
              {tCommon("cancel")}
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  {tCommon("loading")}
                </>
              ) : mode === "create" ? (
                t("createReportingLine")
              ) : (
                t("updateReportingLine")
              )}
            </button>
          </div>
        </form>
      </div>
      {/* Modal backdrop */}
      <div className="modal-backdrop" onClick={onClose}></div>
    </div>
  );
}
