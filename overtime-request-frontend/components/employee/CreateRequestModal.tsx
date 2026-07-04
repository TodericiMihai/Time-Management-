"use client";

import { useState, useEffect } from "react";
import { useTranslations } from 'next-intl';
import { CreateOvertimeRequest, OvertimeRequest } from "@/types/overtime-request";
import { createOvertimeRequest, updateOvertimeRequest, submitOvertimeRequest } from "@/lib/api/overtime-requests";
import { getGMUsers, getUserById, User } from "@/lib/api/users";
import { projectsApi } from "@/lib/api/projects";
import ProjectAutocomplete from "@/components/shared/ProjectAutocomplete";
import { translateBackendError } from '@/lib/utils/translateError';
import { CharacterLimits, exceedsLimit } from "@/lib/validation/character-limits";
import { usePreventScrollOnNumberInput } from "@/hooks/usePreventScrollOnNumberInput";

interface CreateRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentUserId: number;
  editRequest?: OvertimeRequest | null;
}

export default function CreateRequestModal({
  isOpen,
  onClose,
  onSuccess,
  currentUserId,
  editRequest,
}: CreateRequestModalProps) {
  const t = useTranslations('employee.createModal');
  const tCommon = useTranslations('common');
  const tErrors = useTranslations('errors');
  const preventScroll = usePreventScrollOnNumberInput();

  const isEditMode = !!editRequest;

  const [formData, setFormData] = useState<CreateOvertimeRequest>({
    requesterId: currentUserId,
    projectId: "",
    projectName: "",
    userReason: "",
    estimatedHours: 0,
    actualHours: undefined,
    gmId: undefined,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [workflowType, setWorkflowType] = useState<"standard" | "direct">("standard");
  const [gmUsers, setGMUsers] = useState<User[]>([]);
  const [isLoadingGMs, setIsLoadingGMs] = useState(false);
  const [selectedProjectPM, setSelectedProjectPM] = useState<{
    id: number | null;
    name: string | null;
  }>({ id: null, name: null });
  const [pmIsFinalApprover, setPmIsFinalApprover] = useState(false);

  useEffect(() => {
    if (isOpen && editRequest) {
      setFormData({
        requesterId: currentUserId,
        projectId: editRequest.projectId,
        projectName: editRequest.projectName,
        userReason: editRequest.userReason,
        estimatedHours: editRequest.estimatedHours,
        actualHours: editRequest.actualHours ?? undefined,
        gmId: editRequest.gm?.id ?? undefined,
      });

      // Resolve PM from the project data (not the request's saved PM,
      // which may have been cleared by a previous bypassPM save)
      const resolvePM = async () => {
        try {
          const projects = await projectsApi.getUserAssignedProjects(currentUserId);
          const project = projects.find(p => p.projectCode === editRequest.projectId);
          if (project?.projectManagerId) {
            setSelectedProjectPM({ id: project.projectManagerId, name: project.projectManagerName });
            // Check if PM has final approval authority
            try {
              const pmUser = await getUserById(project.projectManagerId);
              const isFinal = !!pmUser.canFinalApproveOvertime;
              setPmIsFinalApprover(isFinal);
              if (isFinal) setWorkflowType("standard");
            } catch {
              setPmIsFinalApprover(false);
            }
          } else {
            setSelectedProjectPM({ id: null, name: null });
            setPmIsFinalApprover(false);
          }
        } catch {
          // Fallback to request's PM if project lookup fails
          if (editRequest.pm) {
            setSelectedProjectPM({ id: editRequest.pm.id, name: editRequest.pm.displayName });
            try {
              const pmUser = await getUserById(editRequest.pm.id);
              const isFinal = !!pmUser.canFinalApproveOvertime;
              setPmIsFinalApprover(isFinal);
              if (isFinal) setWorkflowType("standard");
            } catch {
              setPmIsFinalApprover(false);
            }
          } else {
            setSelectedProjectPM({ id: null, name: null });
            setPmIsFinalApprover(false);
          }
        }
      };
      resolvePM();

      // Set workflow type based on whether request currently has a PM assigned
      if (editRequest.pm) {
        setWorkflowType("standard");
      } else {
        setWorkflowType("direct");
      }
    }
  }, [isOpen, editRequest, currentUserId]);

  useEffect(() => {
    if (!isOpen) return;

    const loadGMs = async () => {
      setIsLoadingGMs(true);
      try {
        const users = await getGMUsers();
        setGMUsers(users);
      } catch {
        // GM list failed to load — will show empty dropdown
      } finally {
        setIsLoadingGMs(false);
      }
    };
    loadGMs();
  }, [isOpen]);

  const handleSubmit = async (isDraft: boolean) => {
    // Basic validation
    const newErrors: Record<string, string> = {};

    if (!formData.projectId.trim()) {
      newErrors.projectId = t('validation.projectRequired');
    }
    // ProjectName will be auto-filled from API, so no need to validate it here
    if (!formData.userReason.trim()) {
      newErrors.userReason = t('validation.reasonRequired');
    } else if (exceedsLimit(formData.userReason, 'UserReason')) {
      newErrors.userReason = t('validation.reasonTooLong');
    }
    if (formData.estimatedHours <= 0) {
      newErrors.estimatedHours = t('validation.hoursGreaterThanZero');
    }
    if (formData.actualHours !== undefined && formData.actualHours <= 0) {
      newErrors.actualHours = t('validation.actualHoursGreaterThanZero');
    }

    // Validate GM is selected when submitting (not drafting)
    if (!isDraft && !formData.gmId && !pmIsFinalApprover) {
      newErrors.gmId = t('validation.gmRequired');
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setIsSubmitting(true);

      let resultRequest;

      if (isEditMode && editRequest) {
        // Update existing draft
        resultRequest = await updateOvertimeRequest(editRequest.id, {
          userReason: formData.userReason,
          estimatedHours: formData.estimatedHours,
          actualHours: formData.actualHours,
          gmId: formData.gmId,
          bypassPM: workflowType === "direct",
        });
      } else {
        // Create new request (creates as Draft by default)
        resultRequest = await createOvertimeRequest({
          ...formData,
          requesterId: currentUserId,
        });
        // If saving as draft with direct-to-GM workflow, clear the PM that was auto-assigned during creation
        if (isDraft && workflowType === "direct") {
          resultRequest = await updateOvertimeRequest(resultRequest.id, { bypassPM: true });
        }
      }

      // If not draft, submit it for approval (changes status based on workflow type)
      if (!isDraft) {
        const bypassPM = workflowType === "direct";
        await submitOvertimeRequest(resultRequest.id, bypassPM);
      }

      // Success! Reset form and close
      setFormData({
        requesterId: currentUserId,
        projectId: "",
        projectName: "",
        userReason: "",
        estimatedHours: 0,
        actualHours: undefined,
        gmId: undefined,
      });
      setSelectedProjectPM({ id: null, name: null });
      setPmIsFinalApprover(false);
      setErrors({});
      onSuccess();
      onClose();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : tErrors('form.submitFailed');
      setErrors({
        submit: translateBackendError(errorMessage, tErrors),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field: keyof CreateOvertimeRequest, value: string | number | undefined) => {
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

  const handleProjectChange = (
    projectCode: string,
    projectName: string,
    projectManagerId: number | null,
    projectManagerName: string | null
  ) => {
    setFormData((prev) => ({
      ...prev,
      projectId: projectCode,
      projectName: projectName,
    }));
    setSelectedProjectPM({ id: projectManagerId, name: projectManagerName });

    // Check if PM has final approval authority
    if (projectManagerId) {
      getUserById(projectManagerId).then(pmUser => {
        setPmIsFinalApprover(!!pmUser.canFinalApproveOvertime);
        if (pmUser.canFinalApproveOvertime) {
          setWorkflowType("standard");
        }
      }).catch(() => setPmIsFinalApprover(false));
    } else {
      setPmIsFinalApprover(false);
    }

    // If project has no PM, force Direct-to-GM workflow
    if (!projectManagerId) {
      setWorkflowType("direct");
    }

    // Clear project-related errors
    if (errors.projectId) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.projectId;
        return newErrors;
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true" aria-labelledby="create-request-title">
      <div className="modal-box max-w-2xl">
        <h3 id="create-request-title" className="font-bold text-2xl mb-6">{isEditMode ? t('editTitle') : t('title')}</h3>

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
          {/* Project Autocomplete - Shows only user's assigned projects */}
          {isEditMode ? (
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">{t('project')}</span>
              </label>
              <div className="input input-bordered flex items-center bg-base-200 cursor-not-allowed">
                {formData.projectName || formData.projectId}
              </div>
            </div>
          ) : (
            <ProjectAutocomplete
              value={formData.projectId}
              onChange={handleProjectChange}
              userId={currentUserId}
              error={errors.projectId}
              disabled={isSubmitting}
              required
            />
          )}

          {/* Estimated Hours */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t('estimatedHours')} <span className="text-error">*</span>
              </span>
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              placeholder={t('estimatedHoursPlaceholder')}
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
          </div>

          {/* Actual Hours */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t('actualHours')}
              </span>
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              placeholder={t('actualHoursPlaceholder')}
              className={`input input-bordered ${errors.actualHours ? "input-error" : ""}`}
              value={formData.actualHours || ""}
              onChange={(e) => {
                const value = e.target.value;
                handleChange("actualHours", value === "" ? undefined : parseFloat(value) || 0);
              }}
              disabled={isSubmitting}
              onWheel={preventScroll}
            />
            {errors.actualHours && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.actualHours}</span>
              </label>
            )}
            <label className="label">
              <span className="label-text-alt text-gray-500">
                {t('actualHoursHint')}
              </span>
            </label>
          </div>

          {/* Reason */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t('reason')} <span className="text-error">*</span>
              </span>
            </label>
            <textarea
              placeholder={t('reasonPlaceholder')}
              className={`textarea textarea-bordered h-32 ${errors.userReason ? "textarea-error" : ""}`}
              value={formData.userReason}
              onChange={(e) => handleChange("userReason", e.target.value)}
              maxLength={CharacterLimits.UserReason}
              disabled={isSubmitting}
            />
            {errors.userReason && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.userReason}</span>
              </label>
            )}
          </div>

          {/* Project Manager (read-only, derived from selected project) */}
          {formData.projectId && (
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">{t('projectManager')}</span>
              </label>
              <div className="input input-bordered flex items-center bg-base-200 cursor-not-allowed">
                {selectedProjectPM.name || t('noPMAssigned')}
              </div>
              {!selectedProjectPM.id && (
                <label className="label">
                  <span className="label-text-alt text-warning">{t('noPMWarning')}</span>
                </label>
              )}
            </div>
          )}

          {/* General Manager Selection */}
          {!pmIsFinalApprover && (
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t('generalManager')} <span className="text-error">*</span>
              </span>
            </label>
            <select
              className={`select select-bordered w-full ${errors.gmId ? "select-error" : ""}`}
              value={formData.gmId || ""}
              onChange={(e) =>
                handleChange("gmId", e.target.value ? parseInt(e.target.value) : undefined)
              }
              disabled={isSubmitting || isLoadingGMs}
            >
              <option value="">{t('selectGM')}</option>
              {gmUsers.map((gm) => (
                <option key={gm.id} value={gm.id}>
                  {gm.displayName}
                </option>
              ))}
            </select>
            {errors.gmId && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.gmId}</span>
              </label>
            )}
          </div>
          )}

          {/* Workflow Selection */}
          {pmIsFinalApprover ? (
            <div className="alert alert-success">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm">
                {t('approvalPathPMFinal', { pm: selectedProjectPM.name ?? '' })}
              </span>
            </div>
          ) : (
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">{t('approvalWorkflow')}</span>
              </label>
              <div className="space-y-2">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="workflowType"
                    value="standard"
                    checked={workflowType === "standard"}
                    onChange={() => setWorkflowType("standard")}
                    className="radio radio-primary mr-3"
                    disabled={isSubmitting || !selectedProjectPM.id}
                  />
                  <div className="flex-1">
                    <span className="font-medium">{t('workflowStandard')}</span>
                    <p className="text-sm text-gray-500">{t('workflowStandardDesc')}</p>
                  </div>
                </label>
                <label className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="workflowType"
                    value="direct"
                    checked={workflowType === "direct"}
                    onChange={() => setWorkflowType("direct")}
                    className="radio radio-primary mr-3"
                    disabled={isSubmitting}
                  />
                  <div className="flex-1">
                    <span className="font-medium">{t('workflowDirect')}</span>
                    <p className="text-sm text-gray-500">{t('workflowDirectDesc')}</p>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* Approval Path Info */}
          {formData.projectId && formData.gmId && !pmIsFinalApprover && (
            <div className="alert alert-info">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span className="text-sm">
                {workflowType === "standard" && selectedProjectPM.name
                  ? t('approvalPathStandard', {
                      pm: selectedProjectPM.name,
                      gm: gmUsers.find(g => g.id === formData.gmId)?.displayName ?? ''
                    })
                  : t('approvalPathDirect', {
                      gm: gmUsers.find(g => g.id === formData.gmId)?.displayName ?? ''
                    })
                }
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="modal-action">
          <button onClick={onClose} className="btn btn-ghost" disabled={isSubmitting}>
            {tCommon('cancel')}
          </button>
          <button
            onClick={() => handleSubmit(true)}
            className="btn btn-outline"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                {t('saving')}
              </>
            ) : (
              t('saveAsDraft')
            )}
          </button>
          <button
            onClick={() => handleSubmit(false)}
            className="btn btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                {t('submitting')}
              </>
            ) : (
              t('submitForApproval')
            )}
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose}></div>
    </div>
  );
}
