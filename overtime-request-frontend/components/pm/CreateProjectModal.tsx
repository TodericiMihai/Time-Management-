"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { CreateProjectInput } from "@/types/project";
import { getUsers, User } from "@/lib/api/users";
import { projectsApi } from "@/lib/api/projects";

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateProjectInput) => Promise<void>;
  currentUserId?: number;
  currentUserRole?: string;
  currentUserName?: string;
}

export default function CreateProjectModal({
  isOpen,
  onClose,
  onSubmit,
  currentUserId,
  currentUserRole,
  currentUserName,
}: CreateProjectModalProps) {
  const t = useTranslations("pm.projectForm");
  const tCommon = useTranslations("common");

  // PM role must be set as their own manager (locked)
  const isPMRole = currentUserRole === "PM";

  const [formData, setFormData] = useState<CreateProjectInput>({
    projectCode: "",
    projectDescription: "",
    projectManagerId: currentUserId || null,
    startDate: null,
    endDate: null,
    projectType: "P",
    location: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [managers, setManagers] = useState<User[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loadingManagers, setLoadingManagers] = useState(false);
  const [selectedTeamMembers, setSelectedTeamMembers] = useState<number[]>([]);
  const [teamSearchQuery, setTeamSearchQuery] = useState("");

  // Fetch potential project managers and all users for team assignment
  useEffect(() => {
    if (!isOpen) return;

    const fetchUsers = async () => {
      try {
        setLoadingManagers(true);
        const users = await getUsers();
        setAllUsers(users);
        // Filter to users who can be project managers
        const eligibleManagers = users.filter(
          (u) => ["PM", "GM", "Admin"].includes(u.role)
        );
        setManagers(eligibleManagers);
      } catch (error) {
        console.error("Failed to fetch users:", error);
      } finally {
        setLoadingManagers(false);
      }
    };

    fetchUsers();
  }, [isOpen]);

  // Handle Escape key to close modal
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        handleClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.projectCode.trim()) {
      newErrors.projectCode = t("errors.codeRequired");
    } else if (!/^[A-Za-z0-9_-]+$/.test(formData.projectCode)) {
      newErrors.projectCode = t("errors.codeFormat");
    }

    if (!formData.projectDescription.trim()) {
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
    if (!validateForm()) return;

    try {
      setIsSubmitting(true);
      await onSubmit(formData);

      // Assign selected team members to the project
      if (selectedTeamMembers.length > 0 && currentUserId) {
        const assignPromises = selectedTeamMembers.map((userId) =>
          projectsApi.assignUserToProject(
            formData.projectCode,
            { userId },
            currentUserId
          ).catch((err) => {
            console.error(`Failed to assign user ${userId}:`, err);
            return null;
          })
        );
        await Promise.all(assignPromises);
      }

      handleClose();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to create project";
      setErrors({ submit: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormData({
      projectCode: "",
      projectDescription: "",
      projectManagerId: currentUserId || null,
      startDate: null,
      endDate: null,
      projectType: "P",
      location: "",
    });
    setErrors({});
    setSelectedTeamMembers([]);
    setTeamSearchQuery("");
    onClose();
  };

  // Filter users available for team assignment (exclude the project manager)
  const availableTeamMembers = allUsers.filter((user) => {
    // Exclude the selected project manager
    if (user.id === formData.projectManagerId) return false;
    // Apply search filter
    if (teamSearchQuery) {
      const query = teamSearchQuery.toLowerCase();
      const displayName = user.displayName?.toLowerCase() || "";
      const email = user.email?.toLowerCase() || "";
      return displayName.includes(query) || email.includes(query);
    }
    return true;
  });

  const toggleTeamMember = (userId: number) => {
    setSelectedTeamMembers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const selectAllFiltered = () => {
    const filteredIds = availableTeamMembers.map((u) => u.id);
    setSelectedTeamMembers((prev) => {
      const newSelection = new Set(prev);
      filteredIds.forEach((id) => newSelection.add(id));
      return Array.from(newSelection);
    });
  };

  const deselectAllFiltered = () => {
    const filteredIds = new Set(availableTeamMembers.map((u) => u.id));
    setSelectedTeamMembers((prev) => prev.filter((id) => !filteredIds.has(id)));
  };

  const handleChange = (field: keyof CreateProjectInput, value: string | number | null) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true">
      <div className="modal-box max-w-2xl">
        <h3 className="font-bold text-2xl mb-6">{t("createTitle")}</h3>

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
          {/* Project Code */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t("projectCode")} <span className="text-error">*</span>
              </span>
            </label>
            <input
              type="text"
              placeholder={t("projectCodePlaceholder")}
              className={`input input-bordered ${errors.projectCode ? "input-error" : ""}`}
              value={formData.projectCode}
              onChange={(e) => handleChange("projectCode", e.target.value.toUpperCase())}
              disabled={isSubmitting}
            />
            {errors.projectCode && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.projectCode}</span>
              </label>
            )}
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
              value={formData.projectDescription}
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
            {isPMRole ? (
              // PM role: show their name in a disabled input (they are auto-assigned)
              <input
                type="text"
                className="input input-bordered bg-base-200"
                value={currentUserName || "You (PM)"}
                disabled
              />
            ) : (
              // GM/Admin: can select any manager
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
            )}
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

          {/* Team Members Selection */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">{t("teamMembers")}</span>
              <span className="label-text-alt">
                {selectedTeamMembers.length} {t("selected")}
              </span>
            </label>
            <div className="bg-base-200 rounded-lg p-4">
              {/* Search and Select/Deselect All */}
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  placeholder={t("searchTeamMembers")}
                  className="input input-bordered input-sm flex-1"
                  value={teamSearchQuery}
                  onChange={(e) => setTeamSearchQuery(e.target.value)}
                  disabled={isSubmitting}
                />
                <button
                  type="button"
                  onClick={selectAllFiltered}
                  className="btn btn-ghost btn-sm"
                  disabled={isSubmitting || availableTeamMembers.length === 0}
                >
                  {t("selectAll")}
                </button>
                <button
                  type="button"
                  onClick={deselectAllFiltered}
                  className="btn btn-ghost btn-sm"
                  disabled={isSubmitting || selectedTeamMembers.length === 0}
                >
                  {t("deselectAll")}
                </button>
              </div>

              {/* User List with Checkboxes */}
              <div className="max-h-48 overflow-y-auto space-y-1">
                {loadingManagers ? (
                  <div className="flex justify-center py-4">
                    <span className="loading loading-spinner loading-sm"></span>
                  </div>
                ) : availableTeamMembers.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-2">
                    {t("noUsersAvailable")}
                  </p>
                ) : (
                  availableTeamMembers.map((user) => (
                    <label
                      key={user.id}
                      className="flex items-center gap-3 p-2 hover:bg-base-300 rounded cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        className="checkbox checkbox-sm checkbox-primary"
                        checked={selectedTeamMembers.includes(user.id)}
                        onChange={() => toggleTeamMember(user.id)}
                        disabled={isSubmitting}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{user.displayName}</p>
                        <p className="text-xs text-gray-500 truncate">{user.email}</p>
                      </div>
                      <span className="badge badge-ghost badge-sm">{user.role}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
            <label className="label">
              <span className="label-text-alt text-gray-500">{t("teamMembersHint")}</span>
            </label>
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
                {t("creating")}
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
