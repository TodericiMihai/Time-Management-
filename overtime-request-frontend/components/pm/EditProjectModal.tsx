"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Project, UpdateProjectInput } from "@/types/project";
import { getUsers, User } from "@/lib/api/users";

interface EditProjectModalProps {
  isOpen: boolean;
  project: Project | null;
  onClose: () => void;
  onSubmit: (code: string, data: UpdateProjectInput) => Promise<void>;
}

export default function EditProjectModal({
  isOpen,
  project,
  onClose,
  onSubmit,
}: EditProjectModalProps) {
  const t = useTranslations("pm.projectForm");
  const tCommon = useTranslations("common");

  const [formData, setFormData] = useState<UpdateProjectInput>({
    projectDescription: "",
    projectManagerId: null,
    startDate: null,
    endDate: null,
    projectType: "P",
    location: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [managers, setManagers] = useState<User[]>([]);
  const [loadingManagers, setLoadingManagers] = useState(false);

  // Initialize form data when project changes
  useEffect(() => {
    if (project) {
      setFormData({
        projectDescription: project.projectDescription,
        projectManagerId: project.projectManagerId,
        startDate: project.startDate?.split("T")[0] || null,
        endDate: project.endDate?.split("T")[0] || null,
        projectType: project.projectType || "P",
        location: project.location || "",
      });
    }
  }, [project]);

  // Fetch potential project managers
  useEffect(() => {
    if (!isOpen) return;

    const fetchManagers = async () => {
      try {
        setLoadingManagers(true);
        const users = await getUsers();
        // Filter to users who can be project managers
        const eligibleManagers = users.filter(
          (u) => ["PM", "GM", "Admin"].includes(u.role)
        );
        setManagers(eligibleManagers);
      } catch (error) {
        console.error("Failed to fetch managers:", error);
      } finally {
        setLoadingManagers(false);
      }
    };

    fetchManagers();
  }, [isOpen]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.projectDescription?.trim()) {
      newErrors.projectDescription = t("errors.descriptionRequired");
    }

    if (formData.startDate && formData.endDate) {
      if (new Date(formData.endDate) < new Date(formData.startDate)) {
        newErrors.endDate = t("errors.endDateBeforeStart");
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!project || !validateForm()) return;

    try {
      setIsSubmitting(true);
      await onSubmit(project.projectCode, formData);
      handleClose();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to update project";
      setErrors({ submit: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setErrors({});
    onClose();
  };

  const handleChange = (field: keyof UpdateProjectInput, value: string | number | null) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  if (!isOpen || !project) return null;

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true">
      <div className="modal-box max-w-2xl">
        <h3 className="font-bold text-2xl mb-6">{t("editTitle")}</h3>

        {errors.submit && (
          <div className="alert alert-error mb-4">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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

        <div className="space-y-4">
          {/* Project Code (Read-only) */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">{t("projectCode")}</span>
            </label>
            <input
              type="text"
              className="input input-bordered bg-base-200"
              value={project.projectCode}
              disabled
            />
            <label className="label">
              <span className="label-text-alt text-gray-500">{t("codeCannotBeChanged")}</span>
            </label>
          </div>

          {/* Project Description */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t("projectDescription")} <span className="text-error">*</span>
              </span>
            </label>
            <input
              type="text"
              placeholder={t("projectDescriptionPlaceholder")}
              className={`input input-bordered ${errors.projectDescription ? "input-error" : ""}`}
              value={formData.projectDescription || ""}
              onChange={(e) => handleChange("projectDescription", e.target.value)}
              disabled={isSubmitting}
            />
            {errors.projectDescription && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.projectDescription}</span>
              </label>
            )}
          </div>

          {/* Project Manager */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">{t("projectManager")}</span>
            </label>
            <select
              className="select select-bordered"
              value={formData.projectManagerId || ""}
              onChange={(e) =>
                handleChange("projectManagerId", e.target.value ? parseInt(e.target.value) : null)
              }
              disabled={isSubmitting || loadingManagers}
            >
              <option value="">{t("selectManager")}</option>
              {managers.map((manager) => (
                <option key={manager.id} value={manager.id}>
                  {manager.displayName} ({manager.role})
                </option>
              ))}
            </select>
          </div>

          {/* Project Type */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">{t("projectType")}</span>
            </label>
            <select
              className="select select-bordered"
              value={formData.projectType || ""}
              onChange={(e) => handleChange("projectType", e.target.value)}
              disabled={isSubmitting}
            >
              <option value="" disabled>{t("selectProjectType")}</option>
              <option value="P">{t("typeP")}</option>
              <option value="P+E">{t("typePE")}</option>
              <option value="E">{t("typeE")}</option>
              <option value="S">{t("typeS")}</option>
            </select>
          </div>

          {/* Location */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">{t("location")}</span>
            </label>
            <input
              type="text"
              placeholder={t("locationPlaceholder")}
              className="input input-bordered"
              value={formData.location || ""}
              onChange={(e) => handleChange("location", e.target.value || null)}
              disabled={isSubmitting}
            />
          </div>

          {/* Dates Row */}
          <div className="grid grid-cols-2 gap-4">
            {/* Start Date */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">{t("startDate")}</span>
              </label>
              <input
                type="date"
                className="input input-bordered"
                value={formData.startDate || ""}
                onChange={(e) => handleChange("startDate", e.target.value || null)}
                disabled={isSubmitting}
              />
            </div>

            {/* End Date */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">{t("endDate")}</span>
              </label>
              <input
                type="date"
                className={`input input-bordered ${errors.endDate ? "input-error" : ""}`}
                value={formData.endDate || ""}
                onChange={(e) => handleChange("endDate", e.target.value || null)}
                disabled={isSubmitting}
              />
              {errors.endDate && (
                <label className="label">
                  <span className="label-text-alt text-error">{errors.endDate}</span>
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="modal-action">
          <button onClick={handleClose} className="btn btn-ghost" disabled={isSubmitting}>
            {tCommon("cancel")}
          </button>
          <button onClick={handleSubmit} className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                {t("saving")}
              </>
            ) : (
              t("save")
            )}
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={handleClose}></div>
    </div>
  );
}
