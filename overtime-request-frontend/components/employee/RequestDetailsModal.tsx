'use client';

import { useTranslations } from 'next-intl';
import { OvertimeRequest, RequestStatus } from "@/types/overtime-request";
import { deleteOvertimeRequest, submitOvertimeRequest, cancelOvertimeRequest, reopenOvertimeRequest } from "@/lib/api/overtime-requests";
import { useState } from "react";

interface RequestDetailsModalProps {
  request: OvertimeRequest | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
  onEdit?: (request: OvertimeRequest) => void;
}

function getStatusBadge(status: RequestStatus, t: (key: string) => string) {
  const badges = {
    Draft: <span className="badge badge-ghost badge-lg">{t('statusDraft')}</span>,
    PendingPM: <span className="badge badge-warning badge-lg">{t('statusPendingPM')}</span>,
    ApprovedPM: <span className="badge badge-info badge-lg">{t('statusApprovedPM')}</span>,
    DeniedPM: <span className="badge badge-error badge-lg">{t('statusDeniedPM')}</span>,
    PendingGM: <span className="badge badge-warning badge-lg">{t('statusPendingGM')}</span>,
    ApprovedGM: <span className="badge badge-success badge-lg">{t('statusApproved')}</span>,
    DeniedGM: <span className="badge badge-error badge-lg">{t('statusDeniedGM')}</span>,
    Cancelled: <span className="badge badge-neutral badge-lg">{t('statusCancelled')}</span>,
  };
  return badges[status];
}

export default function RequestDetailsModal({ request, isOpen, onClose, onUpdate, onEdit }: RequestDetailsModalProps) {
  const t = useTranslations('employee.detailsModal');
  const tCommon = useTranslations('common');

  const [isDeleting, setIsDeleting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isReopening, setIsReopening] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [workflowType] = useState<"standard" | "direct">("standard");
  const [actionError, setActionError] = useState<string | null>(null);

  if (!isOpen || !request) return null;

  const isDraft = request.status === "Draft";
  const isPending = request.status === "PendingPM" || request.status === "PendingGM";
  const isApproved = request.status === "ApprovedGM";
  const isDenied = request.status === "DeniedPM" || request.status === "DeniedGM";
  const isCancelled = request.status === "Cancelled";

  const handleDelete = async () => {
    try {
      setActionError(null);
      setIsDeleting(true);
      await deleteOvertimeRequest(request.id);
      onUpdate();
      onClose();
    } catch {
      setActionError(t('deleteFailed'));
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleSubmit = async () => {
    try {
      setActionError(null);
      setIsSubmitting(true);
      const bypassPM = workflowType === "direct";
      await submitOvertimeRequest(request.id, bypassPM);
      onUpdate();
      onClose();
    } catch {
      setActionError(t('submitFailed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = async () => {
    try {
      setActionError(null);
      setIsCancelling(true);
      await cancelOvertimeRequest(request.id);
      onUpdate();
      onClose();
    } catch {
      setActionError(t('cancelFailed'));
    } finally {
      setIsCancelling(false);
      setShowCancelConfirm(false);
    }
  };

  const handleReopen = async () => {
    try {
      setActionError(null);
      setIsReopening(true);
      await reopenOvertimeRequest(request.id);
      onUpdate();
      onClose();
    } catch {
      setActionError(t('reopenFailed'));
    } finally {
      setIsReopening(false);
    }
  };

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true" aria-labelledby="request-details-title">
      <div className="modal-box max-w-3xl">
        {/* Error Banner */}
        {actionError && (
          <div className="alert alert-error mb-4" role="alert">
            <span>{actionError}</span>
            <button className="btn btn-ghost btn-xs" onClick={() => setActionError(null)}>✕</button>
          </div>
        )}
        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <h3 id="request-details-title" className="font-bold text-2xl">{t('title', { id: request.id })}</h3>
            <p className="text-gray-500 text-sm mt-1">
              {t('created', { date: new Date(request.requestedAt).toLocaleString() })}
            </p>
          </div>
          {getStatusBadge(request.status, t)}
        </div>

        {/* Timeline */}
        <div className="mb-6">
          <h4 className="font-semibold text-lg mb-3">{t('timeline')}</h4>
          <ul className="timeline timeline-vertical">
            <li>
              <div className="timeline-start timeline-box">
                <div className="font-semibold">{t('requestCreated')}</div>
                <div className="text-sm text-gray-500">
                  {new Date(request.requestedAt).toLocaleString()}
                </div>
              </div>
              <div className="timeline-middle">
                <svg className="w-5 h-5 text-success" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              {request.pm ? (
                <hr className={request.pmDecisionAt ? (request.status === "DeniedPM" ? "bg-error" : "bg-success") : "bg-gray-300"} />
              ) : (
                <hr className={request.gmDecisionAt ? (request.status === "DeniedGM" ? "bg-error" : "bg-success") : "bg-gray-300"} />
              )}
            </li>

            {request.pm && (
              <li>
                <hr className={request.pmDecisionAt ? (request.status === "DeniedPM" ? "bg-error" : "bg-success") : "bg-gray-300"} />
                <div className="timeline-middle">
                  {request.pmDecisionAt ? (
                    request.status === "DeniedPM" ? (
                      <svg className="w-5 h-5 text-error" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5 text-success" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    )
                  ) : (
                    <svg className="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                      <circle cx="10" cy="10" r="8" />
                    </svg>
                  )}
                </div>
                <div className="timeline-end timeline-box">
                  <div className="font-semibold">{t('pmDecision')}</div>
                  <div className="text-sm text-gray-500">
                    {request.pmDecisionAt
                      ? new Date(request.pmDecisionAt).toLocaleString()
                      : isDraft
                        ? t('notSubmitted')
                        : t('pending')}
                  </div>
                </div>
                <hr className={request.gmDecisionAt ? (request.status === "DeniedGM" ? "bg-error" : "bg-success") : "bg-gray-300"} />
              </li>
            )}

            <li>
              <hr className={request.gmDecisionAt ? (request.status === "DeniedGM" ? "bg-error" : "bg-success") : "bg-gray-300"} />
              <div className="timeline-middle">
                {request.gmDecisionAt ? (
                  request.status === "DeniedGM" ? (
                    <svg className="w-5 h-5 text-error" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5 text-success" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  )
                ) : (
                  <svg className="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                    <circle cx="10" cy="10" r="8" />
                  </svg>
                )}
              </div>
              <div className={`${request.pm ? 'timeline-start' : 'timeline-end'} timeline-box`}>
                <div className="font-semibold">{t('gmDecision')}</div>
                <div className="text-sm text-gray-500">
                  {request.gmDecisionAt
                    ? new Date(request.gmDecisionAt).toLocaleString()
                    : request.status === "PendingGM"
                      ? t('pending')
                      : "-"}
                </div>
              </div>
            </li>
          </ul>
        </div>

        {/* Project Info */}
        <div className="mb-6">
          <h4 className="font-semibold text-lg mb-3">{t('projectInfo')}</h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">{t('projectName')}</p>
              <p className="font-semibold">{request.projectName}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">{t('projectId')}</p>
              <p className="font-semibold">{request.projectId}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">{t('estimatedHours')}</p>
              <p className="font-semibold">{request.estimatedHours.toFixed(1)} {tCommon('hours')}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">{t('actualHours')}</p>
              <p className="font-semibold">
                {request.actualHours !== null ? `${request.actualHours.toFixed(1)} ${tCommon('hours')}` : "-"}
              </p>
            </div>
          </div>
        </div>

        {/* Reason */}
        <div className="mb-6">
          <h4 className="font-semibold text-lg mb-2">{t('reason')}</h4>
          <div className="bg-base-200 p-4 rounded-lg">
            <p className="text-gray-700">{request.userReason}</p>
          </div>
        </div>

        {/* Approval Path */}
        <div className="mb-6">
          <h4 className="font-semibold text-lg mb-3">{t('approvalWorkflow')}</h4>
          {isDraft ? (
            <div className="flex items-center gap-3 p-4 bg-base-200 rounded-lg">
              {request.pm ? (
                <>
                  <div className="flex items-center gap-2">
                    <div className="avatar placeholder">
                      <div className="bg-primary text-primary-content rounded-full w-8">
                        <span className="text-xs">{request.pm.displayName.split(" ").map(n => n[0]).join("")}</span>
                      </div>
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{request.pm.displayName}</p>
                      <p className="text-xs text-gray-500">{t('projectManager')}</p>
                    </div>
                  </div>
                  <span className="text-gray-400">→</span>
                </>
              ) : null}
              <div className="flex items-center gap-2">
                <div className="avatar placeholder">
                  <div className="bg-secondary text-secondary-content rounded-full w-8">
                    <span className="text-xs">{request.gm?.displayName.split(" ").map(n => n[0]).join("") || "?"}</span>
                  </div>
                </div>
                <div>
                  <p className="font-semibold text-sm">{request.gm?.displayName || t('notAssigned')}</p>
                  <p className="text-xs text-gray-500">{t('generalManager')}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* PM */}
              <div className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="avatar placeholder">
                    <div className="bg-primary text-primary-content rounded-full w-10">
                      <span className="text-xs">{request.pm?.displayName.split(" ").map(n => n[0]).join("")}</span>
                    </div>
                  </div>
                  <div>
                    <p className="font-semibold">{request.pm?.displayName || t('notAssigned')}</p>
                    <p className="text-sm text-gray-500">{t('projectManager')}</p>
                  </div>
                </div>
                <div>
                  {request.pmDecisionAt && request.pmReason && (
                    <div className="text-right">
                      <p className="text-sm font-semibold">{request.status.includes("Denied") && request.status.includes("PM") ? t('denied') : t('approved')}</p>
                      <p className="text-xs text-gray-500">{request.pmReason}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* GM */}
              <div className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="avatar placeholder">
                    <div className="bg-secondary text-secondary-content rounded-full w-10">
                      <span className="text-xs">{request.gm?.displayName.split(" ").map(n => n[0]).join("") || "?"}</span>
                    </div>
                  </div>
                  <div>
                    <p className="font-semibold">{request.gm?.displayName || t('notAssigned')}</p>
                    <p className="text-sm text-gray-500">{t('generalManager')}</p>
                  </div>
                </div>
                <div>
                  {request.gmDecisionAt && request.gmReason && (
                    <div className="text-right">
                      <p className="text-sm font-semibold">{request.status.includes("Denied") && request.status.includes("GM") ? t('denied') : t('approved')}</p>
                      <p className="text-xs text-gray-500">{request.gmReason}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="modal-action">
          {isDraft && (
            <>
              {showDeleteConfirm ? (
                <div className="flex gap-2 items-center">
                  <span className="text-sm text-error">{t('confirmDelete')}</span>
                  <button
                    onClick={handleDelete}
                    className="btn btn-error btn-sm"
                    disabled={isDeleting}
                  >
                    {isDeleting ? <span className="loading loading-spinner loading-xs"></span> : t('confirmDeleteButton')}
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="btn btn-ghost btn-sm"
                    disabled={isDeleting}
                  >
                    {tCommon('cancel')}
                  </button>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    className="btn btn-error btn-outline"
                    disabled={isSubmitting}
                  >
                    {t('delete')}
                  </button>
                  <button onClick={() => { if (onEdit && request) { onEdit(request); onClose(); } }} className="btn btn-ghost" disabled={isSubmitting}>{t('edit')}</button>
                  <button
                    onClick={handleSubmit}
                    className="btn btn-primary"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? <span className="loading loading-spinner loading-sm"></span> : t('submit')}
                  </button>
                </>
              )}
            </>
          )}
          {isPending && (
            <>
              {showCancelConfirm ? (
                <div className="flex gap-2 items-center">
                  <span className="text-sm text-warning">{t('confirmCancel')}</span>
                  <button
                    onClick={handleCancel}
                    className="btn btn-warning btn-sm"
                    disabled={isCancelling}
                  >
                    {isCancelling ? <span className="loading loading-spinner loading-xs"></span> : t('confirmCancelButton')}
                  </button>
                  <button
                    onClick={() => setShowCancelConfirm(false)}
                    className="btn btn-ghost btn-sm"
                    disabled={isCancelling}
                  >
                    {tCommon('cancel')}
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowCancelConfirm(true)}
                  className="btn btn-warning btn-outline"
                >
                  {t('cancelRequest')}
                </button>
              )}
            </>
          )}
          {isCancelled && (
            <>
              {showDeleteConfirm ? (
                <div className="flex gap-2 items-center">
                  <span className="text-sm text-error">{t('confirmDelete')}</span>
                  <button
                    onClick={handleDelete}
                    className="btn btn-error btn-sm"
                    disabled={isDeleting}
                  >
                    {isDeleting ? <span className="loading loading-spinner loading-xs"></span> : t('confirmDeleteButton')}
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="btn btn-ghost btn-sm"
                    disabled={isDeleting}
                  >
                    {tCommon('cancel')}
                  </button>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    className="btn btn-error btn-outline"
                    disabled={isReopening}
                  >
                    {t('delete')}
                  </button>
                  <button
                    onClick={handleReopen}
                    className="btn btn-primary"
                    disabled={isReopening}
                  >
                    {isReopening ? <span className="loading loading-spinner loading-sm"></span> : t('reopenAsDraft')}
                  </button>
                </>
              )}
            </>
          )}
          <button onClick={onClose} className="btn" disabled={isDeleting || isSubmitting}>{tCommon('close')}</button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose}></div>
    </div>
  );
}
