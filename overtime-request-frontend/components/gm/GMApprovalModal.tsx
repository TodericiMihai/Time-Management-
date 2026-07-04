"use client";

import { useState } from "react";
import { useTranslations } from 'next-intl';
import { OvertimeRequest } from "@/types/overtime-request";
import { approveGMRequest, denyGMRequest } from "@/lib/api/gm";
import { translateBackendError } from "@/lib/utils/translateError";
import { usePreventScrollOnNumberInput } from "@/hooks/usePreventScrollOnNumberInput";

interface GMApprovalModalProps {
  request: OvertimeRequest | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  gmId: number;
  mode: "approve" | "deny" | "view";
}

export default function GMApprovalModal({
  request,
  isOpen,
  onClose,
  onSuccess,
  gmId,
  mode,
}: GMApprovalModalProps) {
  const preventScroll = usePreventScrollOnNumberInput();
  const [reason, setReason] = useState("");
  const [actualHours, setActualHours] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const t = useTranslations('gm.approvalModal');
  const tErrors = useTranslations('errors');
  const tCommon = useTranslations('common');

  if (!isOpen || !request) return null;

  const handleApprove = async () => {
    if (!reason.trim()) {
      setError(t('errors.reasonRequiredApproval'));
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const actualHoursNum = actualHours ? parseFloat(actualHours) : undefined;
      await approveGMRequest(request.id, gmId, reason, actualHoursNum);

      setReason("");
      setActualHours("");
      onSuccess();
      onClose();
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : t('errors.failedToApprove');
      setError(translateBackendError(errorMsg, tErrors));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeny = async () => {
    if (!reason.trim()) {
      setError(t('errors.reasonRequiredDenial'));
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      await denyGMRequest(request.id, gmId, reason);

      setReason("");
      onSuccess();
      onClose();
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : t('errors.failedToDeny');
      setError(translateBackendError(errorMsg, tErrors));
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
      <div className="modal-box max-w-3xl" role="dialog" aria-modal="true" aria-labelledby="gm-approval-modal-title">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-base-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-xl text-gray-800" id="gm-approval-modal-title">
                {isViewMode ? t('requestDetails') : t('gmFinalApproval')}
              </h3>
              <p className="text-sm text-gray-500">{t('requestNumber', { id: request.id })}</p>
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

        {/* PM Info Card */}
        {request.pm && (
          <div className="card bg-gradient-to-br from-secondary/5 to-secondary/10 mb-4">
            <div className="card-body p-4">
              <div className="flex items-center gap-3">
                <div className="avatar placeholder" aria-hidden="true">
                  <div className="bg-secondary text-secondary-content rounded-full w-10">
                    <span className="text-sm">
                      {request.pm.displayName.split(" ").map((n) => n[0]).join("")}
                    </span>
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-xs text-gray-500 uppercase tracking-wide">{t('projectManager')}</p>
                  <h4 className="font-semibold text-gray-800">{request.pm.displayName}</h4>
                  <p className="text-xs text-gray-600">{request.pm.upn}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Request Details Card */}
        <div className="card bg-base-200 mb-4">
          <div className="card-body p-4">
            <h4 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {t('requestInfo')}
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col">
                <span className="text-xs text-gray-500 uppercase tracking-wide mb-1">{t('project')}</span>
                <span className="font-semibold text-gray-800">{request.projectId}</span>
                <span className="text-sm text-gray-600">{request.projectName}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-gray-500 uppercase tracking-wide mb-1">{t('requestedDate')}</span>
                <span className="font-semibold text-gray-800">{formatDate(request.requestedAt)}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-gray-500 uppercase tracking-wide mb-1">{t('estimatedHours')}</span>
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="font-bold text-lg text-primary">{request.estimatedHours} {tCommon('hours')}</span>
                </div>
              </div>
              {request.actualHours && (
                <div className="flex flex-col">
                  <span className="text-xs text-gray-500 uppercase tracking-wide mb-1">{t('actualHoursFromPM')}</span>
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="font-bold text-lg text-success">{request.actualHours} {tCommon('hours')}</span>
                  </div>
                </div>
              )}
              <div className="flex flex-col">
                <span className="text-xs text-gray-500 uppercase tracking-wide mb-1">{t('status')}</span>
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
              {t('employeeReason')}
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
                {t('pmDecision')}
              </h4>
              <div className="bg-base-100 p-3 rounded-lg border-l-4 border-success">
                <p className="text-gray-700">{request.pmReason}</p>
              </div>
            </div>
          </div>
        )}

        {/* GM Decision (if exists in view mode) */}
        {request.gmReason && (
          <div className="card bg-base-200 mb-4">
            <div className="card-body p-4">
              <h4 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                {t('gmDecision')}
              </h4>
              <div className="bg-base-100 p-3 rounded-lg border-l-4 border-accent">
                <p className="text-gray-700">{request.gmReason}</p>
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
                {t('yourDecision')}
              </h4>

              <div className="space-y-4">
                {mode === "approve" && (
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-medium flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {t('actualHoursOptional')}
                      </span>
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      className="input input-bordered"
                      value={actualHours}
                      onChange={(e) => setActualHours(e.target.value)}
                      placeholder={t('actualHoursPlaceholder')}
                      onWheel={preventScroll}
                    />
                  </div>
                )}

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-medium flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                      </svg>
                      {t('yourReason')} <span className="text-error">{t('reasonRequired')}</span>
                    </span>
                  </label>
                  <textarea
                    className="textarea textarea-bordered h-24"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={t('reasonPlaceholder')}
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
            {isViewMode ? t('close') : t('cancel')}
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
                  {isSubmitting ? t('processing') : t('finalApprove')}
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
                  {isSubmitting ? t('processing') : t('deny')}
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
