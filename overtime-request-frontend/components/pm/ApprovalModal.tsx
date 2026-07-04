"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { OvertimeRequest } from "@/types/overtime-request";
import { approvePMRequest, denyPMRequest } from "@/lib/api/pm";
import { translateBackendError } from "@/lib/utils/translateError";
import { usePreventScrollOnNumberInput } from "@/hooks/usePreventScrollOnNumberInput";

interface ApprovalModalProps {
  request: OvertimeRequest | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  pmId: number;
  mode: "approve" | "deny" | "view";
}

export default function ApprovalModal({
  request,
  isOpen,
  onClose,
  onSuccess,
  pmId,
  mode,
}: ApprovalModalProps) {
  const t = useTranslations("pm");
  const tCommon = useTranslations("common");
  const preventScroll = usePreventScrollOnNumberInput();
  const [reason, setReason] = useState("");
  const [actualHours, setActualHours] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pre-fill actual hours if employee already provided them
  useEffect(() => {
    if (request?.actualHours !== null && request?.actualHours !== undefined) {
      setActualHours(request.actualHours.toString());
    } else {
      setActualHours("");
    }
  }, [request]);

  if (!isOpen || !request) return null;

  const handleApprove = async () => {
    if (!reason.trim()) {
      setError(t("approvalModal.errors.reasonRequired"));
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const actualHoursNum = actualHours ? parseFloat(actualHours) : undefined;
      await approvePMRequest(request.id, pmId, reason, actualHoursNum);

      setReason("");
      setActualHours("");
      onSuccess();
      onClose();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : t("approvalModal.errors.failedToApprove");
      setError(translateBackendError(errorMessage, t));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeny = async () => {
    if (!reason.trim()) {
      setError(t("approvalModal.errors.reasonRequired"));
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      await denyPMRequest(request.id, pmId, reason);

      setReason("");
      onSuccess();
      onClose();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : t("approvalModal.errors.failedToDeny");
      setError(translateBackendError(errorMessage, t));
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const isViewMode = mode === "view";

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-3xl" role="dialog" aria-modal="true" aria-labelledby="pm-approval-modal-title">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-base-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-xl text-gray-800" id="pm-approval-modal-title">
                {isViewMode ? t("approvalModal.requestDetails") : t("approvalModal.title")}
              </h3>
              <p className="text-sm text-gray-500">{t("approvalModal.requestNumber", { id: request.id })}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="btn btn-sm btn-circle btn-ghost"
            disabled={isSubmitting}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Employee Info Card */}
        <div className="card bg-gradient-to-br from-primary/5 to-primary/10 mb-4">
          <div className="card-body p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="avatar placeholder" aria-hidden="true">
                <div className="bg-primary text-primary-content rounded-full w-12">
                  <span className="text-lg">
                    {request.requester.displayName.split(" ").map((n) => n[0]).join("")}
                  </span>
                </div>
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-lg text-gray-800">{request.requester.displayName}</h4>
                <p className="text-sm text-gray-600">{request.requester.upn}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Request Details Card */}
        <div className="card bg-base-200 mb-4">
          <div className="card-body p-4">
            <h4 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {t("approvalModal.requestInfo")}
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col">
                <span className="text-xs text-gray-500 uppercase tracking-wide mb-1">{t("approvalModal.project")}</span>
                <span className="font-semibold text-gray-800">{request.projectId}</span>
                <span className="text-sm text-gray-600">{request.projectName}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-gray-500 uppercase tracking-wide mb-1">{t("approvalModal.requestedDate")}</span>
                <span className="font-semibold text-gray-800">{formatDate(request.requestedAt)}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-gray-500 uppercase tracking-wide mb-1">{t("approvalModal.estimatedHours")}</span>
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="font-bold text-lg text-primary">{request.estimatedHours} hrs</span>
                </div>
              </div>
              {request.actualHours !== null && (
                <div className="flex flex-col">
                  <span className="text-xs text-gray-500 uppercase tracking-wide mb-1">{t("approvalModal.actualHoursFromEmployee")}</span>
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="font-bold text-lg text-success">{request.actualHours} hrs</span>
                  </div>
                </div>
              )}
              <div className="flex flex-col">
                <span className="text-xs text-gray-500 uppercase tracking-wide mb-1">{t("approvalModal.status")}</span>
                <span className="badge badge-info">{request.status}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Employee Reason Card */}
        <div className="card bg-base-200 mb-4">
          <div className="card-body p-4">
            <h4 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
              <svg className="w-5 h-5 text-info" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
              {t("approvalModal.employeeReason")}
            </h4>
            <div className="bg-base-100 p-3 rounded-lg border-l-4 border-info">
              <p className="text-gray-700 italic">{request.userReason}</p>
            </div>
          </div>
        </div>

        {/* PM Decision (if exists) */}
        {request.pmReason && (
          <div className="card bg-base-200 mb-4">
            <div className="card-body p-4">
              <h4 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <svg className="w-5 h-5 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {t("approvalModal.pmDecision")}
              </h4>
              <div className="bg-base-100 p-3 rounded-lg border-l-4 border-success">
                <p className="text-gray-700">{request.pmReason}</p>
              </div>
            </div>
          </div>
        )}

        {/* Decision Section (only if not view mode) */}
        {!isViewMode && (
          <div className="card bg-gradient-to-br from-warning/5 to-warning/10 border-2 border-warning/20">
            <div className="card-body p-4">
              <h4 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-warning" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                {t("approvalModal.yourDecision")}
              </h4>

              <div className="space-y-4">
                {mode === "approve" && (
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-medium flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {t("approvalModal.actualHours")}
                      </span>
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      className="input input-bordered"
                      value={actualHours}
                      onChange={(e) => setActualHours(e.target.value)}
                      placeholder={t("approvalModal.actualHoursPlaceholder")}
                      onWheel={preventScroll}
                    />
                    {request.actualHours && (
                      <label className="label">
                        <span className="label-text-alt text-info">
                          {t("approvalModal.actualHoursHint", { hours: request.actualHours })}
                        </span>
                      </label>
                    )}
                  </div>
                )}

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-medium flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                      </svg>
                      {t("approvalModal.yourReason")} <span className="text-error">{t("approvalModal.reasonRequired")}</span>
                    </span>
                  </label>
                  <textarea
                    className="textarea textarea-bordered h-24"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={t("approvalModal.reasonPlaceholder")}
                    disabled={isSubmitting}
                  />
                </div>

                {error && (
                  <div className="alert alert-error shadow-lg" role="alert">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>{error}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-2 mt-6">
          <button
            onClick={onClose}
            className="btn btn-ghost gap-2"
            disabled={isSubmitting}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            {isViewMode ? t("approvalModal.close") : tCommon("cancel")}
          </button>
          {!isViewMode && (
            <>
              {mode === "approve" ? (
                <button
                  onClick={handleApprove}
                  className="btn btn-success gap-2"
                  disabled={isSubmitting}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {isSubmitting ? t("approvalModal.approving") : t("approvalModal.approveAndForward")}
                </button>
              ) : (
                <button
                  onClick={handleDeny}
                  className="btn btn-error gap-2"
                  disabled={isSubmitting}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  {isSubmitting ? t("approvalModal.denying") : t("approvalModal.deny")}
                </button>
              )}
            </>
          )}
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose}></div>
    </div>
  );
}
