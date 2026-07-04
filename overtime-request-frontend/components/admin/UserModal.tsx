"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { User, UserRole } from "@/types/auth";
import { CreateUserDto, UpdateUserDto } from "@/lib/api/admin";
import { CharacterLimits, exceedsLimit } from "@/lib/validation/character-limits";

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: CreateUserDto | UpdateUserDto, userId?: number) => Promise<void>;
  mode: "create" | "edit";
  user?: User | null;
}

const USER_ROLES: UserRole[] = ["User", "PM", "GM", "Admin"];

export default function UserModal({ isOpen, onClose, onSave, mode, user }: UserModalProps) {
  const t = useTranslations("admin.users.modal");
  const tCommon = useTranslations("common");

  const [formData, setFormData] = useState({
    upn: "",
    displayName: "",
    role: "User" as UserRole,
    isActive: true,
    canAccessStatistics: false,
    canFinalApproveOvertime: false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset form when modal opens or user changes
  useEffect(() => {
    if (isOpen) {
      if (mode === "edit" && user) {
        setFormData({
          upn: user.upn,
          displayName: user.displayName,
          role: user.role,
          isActive: user.isActive,
          canAccessStatistics: user.canAccessStatistics,
          canFinalApproveOvertime: user.canFinalApproveOvertime,
        });
      } else if (mode === "create") {
        setFormData({
          upn: "",
          displayName: "",
          role: "User",
          isActive: true,
          canAccessStatistics: false,
          canFinalApproveOvertime: false,
        });
      }
      setErrors({});
    }
  }, [isOpen, mode, user]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Validation for create mode
    if (mode === "create") {
      if (!formData.upn.trim()) {
        newErrors.upn = t("validation.upnRequired");
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.upn)) {
        newErrors.upn = t("validation.upnInvalid");
      } else if (exceedsLimit(formData.upn, 'Upn')) {
        newErrors.upn = t("validation.upnTooLong");
      }
    }

    // Display name validation (both modes)
    if (!formData.displayName.trim()) {
      newErrors.displayName = t("validation.displayNameRequired");
    } else if (exceedsLimit(formData.displayName, 'DisplayName')) {
      newErrors.displayName = t("validation.displayNameTooLong");
    }

    if (!formData.role) {
      newErrors.role = t("validation.roleRequired");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setIsSubmitting(true);

      if (mode === "create") {
        const createData: CreateUserDto = {
          upn: formData.upn,
          displayName: formData.displayName,
          role: formData.role,
          canAccessStatistics: formData.canAccessStatistics,
          canFinalApproveOvertime: formData.canFinalApproveOvertime,
        };
        await onSave(createData);
      } else if (mode === "edit" && user) {
        const updateData: UpdateUserDto = {
          displayName: formData.displayName,
          role: formData.role,
          isActive: formData.isActive,
          canAccessStatistics: formData.canAccessStatistics,
          canFinalApproveOvertime: formData.canFinalApproveOvertime,
        };
        await onSave(updateData, user.id);
      }

      // Success! Close modal
      onClose();
    } catch (error) {
      setErrors({
        submit: error instanceof Error ? error.message : "Failed to save user",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field: string, value: string | boolean) => {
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

  if (!isOpen) return null;

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-2xl" role="dialog" aria-modal="true" aria-labelledby="user-modal-title">
        <h3 className="font-bold text-2xl mb-6" id="user-modal-title">
          {mode === "create" ? t("createTitle") : t("editTitle")}
        </h3>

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

        <div className="space-y-4">
          {/* Display Name */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t("displayName")} <span className="text-error">{t("required")}</span>
              </span>
            </label>
            <input
              type="text"
              placeholder={t("displayNamePlaceholder")}
              className={`input input-bordered ${errors.displayName ? "input-error" : ""}`}
              value={formData.displayName}
              onChange={(e) => handleChange("displayName", e.target.value)}
              maxLength={CharacterLimits.DisplayName}
              disabled={isSubmitting}
            />
            {errors.displayName && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.displayName}</span>
              </label>
            )}
          </div>

          {/* UPN/Email */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t("upnEmail")} <span className="text-error">{t("required")}</span>
              </span>
            </label>
            <input
              type="email"
              placeholder={t("upnEmailPlaceholder")}
              className={`input input-bordered ${errors.upn ? "input-error" : ""}`}
              value={formData.upn}
              onChange={(e) => handleChange("upn", e.target.value)}
              maxLength={CharacterLimits.Upn}
              disabled={isSubmitting || mode === "edit"}
            />
            {errors.upn && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.upn}</span>
              </label>
            )}
            {mode === "edit" && (
              <label className="label">
                <span className="label-text-alt text-gray-500">
                  {t("upnCannotChange")}
                </span>
              </label>
            )}
          </div>

          {/* Role */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t("role")} <span className="text-error">{t("required")}</span>
              </span>
            </label>
            <select
              className={`select select-bordered ${errors.role ? "select-error" : ""}`}
              value={formData.role}
              onChange={(e) => handleChange("role", e.target.value)}
              disabled={isSubmitting}
            >
              {USER_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
            {errors.role && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.role}</span>
              </label>
            )}
            <label className="label">
              <span className="label-text-alt text-gray-500">
                {t("roleDescription")}
              </span>
            </label>
          </div>

          {/* Active Status (Edit mode only) */}
          {mode === "edit" && (
            <div className="form-control">
              <label className="label cursor-pointer justify-start gap-4">
                <input
                  type="checkbox"
                  className="toggle toggle-success"
                  checked={formData.isActive}
                  onChange={(e) => handleChange("isActive", e.target.checked)}
                  disabled={isSubmitting}
                />
                <div>
                  <span className="label-text font-semibold">{t("activeStatus")}</span>
                  <div className="label-text-alt text-gray-500">
                    {t("activeStatusDescription")}
                  </div>
                </div>
              </label>
            </div>
          )}

          {/* Statistics Access */}
          <div className="form-control">
            <label className="label cursor-pointer justify-start gap-4">
              <input
                type="checkbox"
                className="toggle toggle-primary"
                checked={formData.canAccessStatistics}
                onChange={(e) => handleChange("canAccessStatistics", e.target.checked)}
                disabled={isSubmitting}
              />
              <div>
                <span className="label-text font-semibold">{t("canAccessStatistics")}</span>
                <div className="label-text-alt text-gray-500">
                  {t("canAccessStatisticsDescription")}
                </div>
              </div>
            </label>
          </div>

          {/* Final Overtime Approval */}
          <div className="form-control">
            <label className="label cursor-pointer justify-start gap-4">
              <input
                type="checkbox"
                className="toggle toggle-secondary"
                checked={formData.canFinalApproveOvertime}
                onChange={(e) => handleChange("canFinalApproveOvertime", e.target.checked)}
                disabled={isSubmitting}
              />
              <div>
                <span className="label-text font-semibold">{t("canFinalApproveOvertime")}</span>
                <div className="label-text-alt text-gray-500">
                  {t("canFinalApproveOvertimeDescription")}
                </div>
              </div>
            </label>
          </div>

          {/* Info Alert */}
          {mode === "create" && (
            <div className="alert alert-info" role="alert">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span className="text-sm">
                {t("infoAfterCreate")}
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="modal-action">
          <button onClick={onClose} className="btn btn-ghost" disabled={isSubmitting}>
            {tCommon("cancel")}
          </button>
          <button onClick={handleSubmit} className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                {t("saving")}
              </>
            ) : mode === "create" ? (
              t("createUser")
            ) : (
              t("saveChanges")
            )}
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose}></div>
    </div>
  );
}
